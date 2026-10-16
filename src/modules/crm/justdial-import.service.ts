import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "@/lib/db";
import { getJustdialConfig, updateImportLog } from "./lead-source.service";
import { processJustdialLead } from "./crm-lead-conversion.service";

const globalForScraper = globalThis as unknown as {
  justdialStatus?: Record<string, any>;
  justdialScreenshot?: Record<string, string>;
};

if (!globalForScraper.justdialStatus) {
  globalForScraper.justdialStatus = {};
}
if (!globalForScraper.justdialScreenshot) {
  globalForScraper.justdialScreenshot = {};
}

// Thrown only when we've positively confirmed the session is dead (redirected
// to login). Every other failure — browser launch errors, a blank/short page,
// a Cloudflare interstitial, a missing tooltip — is transient: it can clear up
// on its own (server warming up, Justdial briefly rate-limiting, a slow
// render) and gets retried automatically instead of demanding the user
// re-paste cookies that were never the problem.
class CookieExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CookieExpiredError";
  }
}

// Static fallback set of known Justdial badge/status pill text, kept in
// sync with the dynamic per-card set computed from the actual badges on
// each card (see the extraction loop below) so a name is never mistaken
// for a badge even if a card's badges fail to read for some reason.
export const JUSTDIAL_BADGE_TEXT = new Set([
  "read", "new", "missed enquiry", "hot", "hot enquiry", "unresponded",
  "very high", "high", "medium", "low",
]);

export function isJustdialBadgeText(text: string, dynamicBadgeText?: Iterable<string>): boolean {
  const normalized = text.trim().toLowerCase();
  if (JUSTDIAL_BADGE_TEXT.has(normalized)) return true;
  if (dynamicBadgeText) {
    for (const badge of dynamicBadgeText) {
      if (badge.trim().toLowerCase() === normalized) return true;
    }
  }
  return false;
}

// Matches Justdial's relative enquiry-timestamp header ("Yesterday, 03:05
// pm", "Today, 12:31 am", "27 Jul, 09:23 AM") so it's never mistaken for the
// customer's name when a name selector fails to match.
const DATE_TIME_LINE_RE =
  /^(today|yesterday|mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b.*\d{1,2}:\d{2}\s*(am|pm)?$/i;
const BARE_TIME_RE = /^\d{1,2}:\d{2}\s*(am|pm)$/i;
const DATE_ONLY_RE = /^\d{1,2}\s+[A-Za-z]{3},?\s*\d{1,2}:\d{2}\s*(am|pm)$/i;

export function isJustdialDateTimeText(text: string): boolean {
  const normalized = text.trim();
  return (
    DATE_TIME_LINE_RE.test(normalized) ||
    BARE_TIME_RE.test(normalized) ||
    DATE_ONLY_RE.test(normalized)
  );
}

// Promo/CTA banner lines Justdial injects above the name on some cards
// (e.g. "BE THE 1st TO RESPOND") — confirmed from a real scraped record
// where this got picked up as the customer name.
const CTA_BANNER_RE = /^be the \d+(st|nd|rd|th) to respond$/i;

export function isJustdialNoiseText(text: string): boolean {
  return CTA_BANNER_RE.test(text.trim());
}

// UI (src/app/(dashboard)/crm/lead-sources/page.tsx) looks for this exact
// prefix to decide whether to show "Offline (Update Needed)" — keep both in
// sync if you change it.
const COOKIE_EXPIRED_TAG = "[COOKIE_EXPIRED]";

const MAX_IMPORT_ATTEMPTS = 3;
const RETRY_BACKOFF_MS = 5000;

function getLocalCookiePath() {
  const configuredPath = process.env.JUSTDIAL_COOKIE_FILE?.trim();
  return configuredPath
    ? path.resolve(configuredPath)
    : path.join(os.homedir(), "Downloads", "Cookie.txt");
}

function updateScrapeProgress(
  orgId: string,
  status: "IDLE" | "RUNNING" | "SUCCESS" | "FAILED",
  currentStep: string,
  newLog: string | null,
  currentUrl: string,
  processedCount: number,
  totalCount: number,
  existingLogs: string[]
) {
  if (newLog) {
    existingLogs.push(`[${new Date().toLocaleTimeString("en-IN")}] ${newLog}`);
    if (existingLogs.length > 15) {
      existingLogs.shift();
    }
  }

  globalForScraper.justdialStatus![orgId] = {
    status,
    currentStep,
    processedCount,
    totalCount,
    logs: existingLogs,
    currentUrl,
    timestamp: new Date().toISOString(),
  };
}

// Justdial's own dashboard shows unrelated promo noise on top of the leads
// list — a "Competitors are Staying Ahead" modal, floating offer widgets,
// etc. None of them block the DOM underneath, but they can intercept clicks
// (Call button, Show Details, the All tab) and they clutter screenshots.
// Bounded, best-effort, never fatal: if nothing matches, this is a no-op.
async function dismissKnownOverlays(page: any): Promise<number> {
  const closeSelectors = [
    '[aria-label*="close" i]',
    '[aria-label*="dismiss" i]',
    'button:has-text("×")',
    'button.close',
    '.modal-close',
    '[class*="close-icon" i]',
    '[class*="modal" i] [class*="close" i]',
    '[class*="popup" i] [class*="close" i]',
  ];

  let dismissed = 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    let clickedThisRound = false;
    for (const selector of closeSelectors) {
      try {
        const candidate = page.locator(selector).first();
        if ((await candidate.count()) > 0 && (await candidate.isVisible())) {
          await candidate.click({ timeout: 2000 });
          dismissed++;
          clickedThisRound = true;
          await page.waitForTimeout(400);
          break;
        }
      } catch (e) {
        // Overlay may have closed itself or detached mid-click — move on.
      }
    }
    if (!clickedThisRound) break;
  }
  return dismissed;
}

async function captureScrapeScreenshot(orgId: string, page: any) {
  try {
    const screenshotBuffer = await page.screenshot({ type: "png", timeout: 4000 });
    const base64 = screenshotBuffer.toString("base64");
    globalForScraper.justdialScreenshot![orgId] = `data:image/png;base64,${base64}`;
  } catch (err) {
    console.error("[Justdial Scraper] Error capturing live screenshot in memory:", err);
  }
}

async function attemptJustdialImport(orgId: string, sysUserId: string, logId: string, attempt: number) {
  let browser: any = null;
  let page: any = null;
  let successCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let totalCount = 0;
  const errors: string[] = [];

  const scraperLogs: string[] = [];
  let currentUrl = "";
  
  const updateProgress = (step: string, logMsg: string | null) => {
    updateScrapeProgress(
      orgId,
      "RUNNING",
      step,
      logMsg,
      currentUrl,
      successCount + updatedCount + failedCount + skippedCount,
      totalCount,
      scraperLogs
    );
  };

  try {
    updateProgress(
      "Initializing browser context...",
      attempt === 1
        ? "Initializing Justdial Importer scraper..."
        : `Retrying after a transient failure (attempt ${attempt}/${MAX_IMPORT_ATTEMPTS})...`,
    );

    const config = await getJustdialConfig(orgId);
    if (!config) {
      throw new Error("Justdial integration is not configured for this organisation.");
    }

    const dashboardUrl = config.dashboardUrl;
    if (!dashboardUrl || dashboardUrl.trim() === "") {
      throw new Error("Justdial dashboard URL is not set in configuration.");
    }

    // 1. Gather cookies from the database or the configured local fallback.
    let cookiesJson = config.cookiesJson;
    if (!cookiesJson || cookiesJson.trim() === "") {
      const localCookiePath = getLocalCookiePath();
      if (fs.existsSync(localCookiePath)) {
        cookiesJson = fs.readFileSync(localCookiePath, "utf8");
      }
    }

    if (!cookiesJson || cookiesJson.trim() === "") {
      throw new Error("Active session cookies are required. Please paste your cookie JSON in configuration.");
    }

    let rawCookies: any[] = [];
    try {
      rawCookies = JSON.parse(cookiesJson);
    } catch (e) {
      throw new Error("Invalid cookie JSON format. Please paste a valid JSON array of cookies.");
    }

    // Map cookies format to Playwright format
    const playwrightCookies = rawCookies.map((c: any) => {
      let sameSite = c.sameSite;
      if (sameSite === "no_restriction" || sameSite === null || sameSite === undefined) {
        sameSite = "Lax";
      } else if (sameSite.toLowerCase() === "strict") {
        sameSite = "Strict";
      } else if (sameSite.toLowerCase() === "lax") {
        sameSite = "Lax";
      } else if (sameSite.toLowerCase() === "none") {
        sameSite = "None";
      } else {
        sameSite = "Lax";
      }
      return {
        name: c.name,
        value: c.value,
        domain: c.domain.startsWith(".") ? c.domain : `.${c.domain}`,
        path: c.path || "/",
        expires: c.expirationDate || undefined,
        httpOnly: c.httpOnly || false,
        secure: c.secure || false,
        sameSite: sameSite,
      };
    });

    // 2. Launch Browser
    const headless = process.env.JUSTDIAL_HEADLESS !== "false";
    // Production (Hostinger shared Node hosting) has no display server to run
    // a headful browser against — always configure BROWSERLESS_URL there,
    // this is only a safety fallback if that's ever unset.
    const isHeadlessOnlyEnvironment = process.env.NODE_ENV === "production";
    const remoteUrl = process.env.PLAYWRIGHT_SERVICE_URL || process.env.BROWSERLESS_URL;

    if (remoteUrl) {
      updateProgress("Connecting to remote browser...", `Connecting to browser service at: ${remoteUrl}`);
      browser = await chromium.connectOverCDP(remoteUrl);
    } else {
      const launchArgs = [
        "--disable-http2",
        "--disable-blink-features=AutomationControlled"
      ];

      let runHeadless = headless;
      if (isHeadlessOnlyEnvironment) {
        runHeadless = true;
      } else if (headless) {
        // Local dev: run headful offscreen to bypass bot WAF detection filters
        runHeadless = false;
        launchArgs.push("--window-position=4000,0");
        launchArgs.push("--window-size=1280,800");
      }

      updateProgress("Launching browser...", `Launching local browser (headless: ${runHeadless})...`);
      browser = await chromium.launch({
        headless: runHeadless,
        args: launchArgs
      });
    }

    const context = await browser.newContext({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 800 }
    });

    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false,
      });
    });

    await context.addCookies(playwrightCookies);
    page = await context.newPage();

    let targetUrl = dashboardUrl;

    try {
      const urlObj = new URL(targetUrl);
      // Fix the PATH only (old saved configs point at a bare /leaddashboard
      // route) — this used to be a blind string replace on the whole URL,
      // which also mangled `tab=leaddashboard` in the query string into
      // `tab=enquiries`. That query param is how Justdial's SPA picks the
      // "All" enquiries view; corrupting it silently landed the scraper on
      // whatever filter (effectively "Unresponded") that broken value
      // defaulted to. `tab=leaddashboard` is the confirmed "All" tab value.
      if (urlObj.pathname.includes("leaddashboard")) {
        urlObj.pathname = urlObj.pathname.replace("leaddashboard", "enquiries");
      }
      urlObj.searchParams.delete("searchid");
      urlObj.searchParams.set("tab", "leaddashboard");
      targetUrl = urlObj.toString();
    } catch (e) {}
    currentUrl = targetUrl;
    updateProgress("Navigating to Justdial...", `Navigating browser to enquiries page: ${targetUrl}`);
    
    let navigationDone = false;
    const screenshotLoop = (async () => {
      while (!navigationDone) {
        try {
          if (page && !page.isClosed()) {
            await captureScrapeScreenshot(orgId, page);
          }
        } catch (e) {}
        await new Promise(r => setTimeout(r, 4000));
      }
    })();

    try {
      await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 35000 });
    } catch (e: any) {
      console.warn("[Justdial Scraper] Navigation warning/timeout, proceeding anyway:", e.message);
      await page.waitForTimeout(5000);
    } finally {
      navigationDone = true;
    }
    currentUrl = page.url();
    await captureScrapeScreenshot(orgId, page);
    await page.waitForTimeout(2000);
    await captureScrapeScreenshot(orgId, page);
    // Check if redirect to login happened
    const currentUrlCheck = page.url();
    if (currentUrlCheck.includes("/login") || currentUrlCheck.includes("/signin") || await page.locator('input[type="tel"]').count() > 0 && await page.locator('button:has-text("Login")').count() > 0) {
      updateScrapeProgress(orgId, "FAILED", "Session Expired", "Authentication expired. Redirection to login detected.", currentUrlCheck, 0, 0, scraperLogs);
      throw new CookieExpiredError("Justdial session expired or invalid. Please refresh the Cookie JSON in Lead Sources settings.");
    }

    updateProgress("Session verified. Loading leads container...", "Justdial session cookie verified. Locating leads grid...");

    // Dismiss promo noise (e.g. "Competitors are Staying Ahead" modal, the
    // floating offer widget) before it can intercept clicks on the All tab,
    // Show Details, or the Call button below.
    const dismissedAtLoad = await dismissKnownOverlays(page);
    if (dismissedAtLoad > 0) {
      updateProgress(`Dismissed ${dismissedAtLoad} overlay(s)`, `Closed ${dismissedAtLoad} promo/notification overlay(s) on load.`);
      await captureScrapeScreenshot(orgId, page);
    }

    // Confirmed by manually watching the dashboard: Justdial's filter tabs
    // (My City / Date / All / New / Missed / Unresponded / ...) are pure
    // client-side state — the page always lands on "Unresponded" regardless
    // of any `tab=` query param, and nothing but an actual click on the
    // "All" pill switches it. This is not optional or best-effort: without
    // it every run scrapes a near-empty filtered list.
    try {
      // Wait for the filter bar itself to render before hunting inside it —
      // it's injected client-side after the initial page load.
      await page.locator(':text-is("My City")').first().waitFor({ state: "visible", timeout: 15000 });
    } catch (e: any) {
      console.warn("[Justdial Scraper] Filter bar ('My City') never appeared, proceeding anyway:", e.message);
    }

    try {
      const allTabCandidates = [
        'button:text-is("All")',
        '[role="tab"]:text-is("All")',
        'a:text-is("All")',
        'div:text-is("All")',
        'span:text-is("All")',
        ':text-is("All")',
      ];
      let allTab = null;
      let allTabSelectorUsed: string | null = null;
      for (const selector of allTabCandidates) {
        const candidate = page.locator(selector).first();
        if ((await candidate.count()) > 0) {
          allTab = candidate;
          allTabSelectorUsed = selector;
          break;
        }
      }
      if (allTab) {
        updateProgress('Switching to "All" tab...', `Found "All" filter tab (matched: ${allTabSelectorUsed}), clicking to clear Unresponded/New/Missed filter.`);
        await allTab.scrollIntoViewIfNeeded();
        await allTab.click({ timeout: 10000 });
        await page.waitForTimeout(2000);
        await captureScrapeScreenshot(orgId, page);
        updateProgress('"All" tab clicked', "Confirmed click on the All filter tab.");
      } else {
        updateProgress('"All" tab not found', 'WARNING: no "All" filter tab matched any selector — this run will likely only see the Unresponded list. The scraper needs its selectors updated.');
        if (errors.length < 20) {
          errors.push(`Could not find the "All" filter tab — likely scraping the Unresponded list only, not the full enquiry list.`);
        }
      }
    } catch (e: any) {
      console.warn("[Justdial Scraper] Could not switch to 'All' tab, proceeding with default filter:", e.message);
      if (errors.length < 20) {
        errors.push(`Failed to click the "All" filter tab (${e.message}) — this run may only cover the Unresponded list.`);
      }
    }

    await dismissKnownOverlays(page);

    // 3. Extract Lead Cards
    // Wait for the cards container to render
    const cardWrapper = page.locator('div.enquiry-card');
    try {
      await cardWrapper.first().waitFor({ state: "visible", timeout: 25000 });
    } catch (e: any) {
      const htmlContent = await page.content();
      if (htmlContent.includes("Cloudflare") || htmlContent.includes("Attention Required!")) {
        throw new Error("Blocked by Cloudflare protection. Please refresh cookies in configuration.");
      }
      if (htmlContent.length < 800) {
        throw new Error("Empty response or blank page received from Justdial. Session cookies are expired or invalid.");
      }
      if (await page.locator('input[type="tel"]').count() > 0) {
        throw new CookieExpiredError("Justdial redirected to login. Cookies are expired.");
      }
      throw new Error(`Leads container not found. HTML size: ${htmlContent.length} bytes.`);
    }
    await captureScrapeScreenshot(orgId, page);

    // Scroll to load more cards if needed
    const limit = config.maxLeads || 50;
    let prevCount = 0;
    for (let scroll = 0; scroll < 10; scroll++) {
      const currentCount = await cardWrapper.locator('div.card-body').count();
      if (currentCount >= limit || currentCount === prevCount) {
        break;
      }
      prevCount = currentCount;
      updateProgress(`Scrolling to load more leads... (Found: ${currentCount})`, `Scrolling to load more leads. Found so far: ${currentCount}`);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(2000);
      await dismissKnownOverlays(page);
      await captureScrapeScreenshot(orgId, page);
    }

    const cards = await cardWrapper.locator('div.card-body').all();
    totalCount = Math.min(cards.length, limit);
    updateProgress(`Found ${cards.length} leads. Starting extraction...`, `Found ${cards.length} lead elements. Extracting top ${totalCount} records.`);

    const leadsData: any[] = [];

    for (let i = 0; i < totalCount; i++) {
      try {
        const card = cards[i];

        // Name. The `styles_userInfo__cLXcm` wrapper is a CSS-Modules build
        // hash that changes on every Justdial frontend redeploy — querying
        // scoped to it silently breaks extraction for every card the moment
        // they ship a new build. `font14`/`fw-semibold` are plain utility
        // classes on the same element, so drop the hashed scope and match
        // those directly; if even that's gone, fall back to the first
        // non-empty line of the card's visible text (name is always first).
        //
        // CONFIRMED BUG (2026-10-13): Justdial also puts `font14 fw-semibold`
        // on the status badge span (e.g. "Read"), and it can appear before
        // the real name in DOM order, so `.first()` silently grabbed the
        // badge instead — every card ended up with customerName === "READ".
        // Fix: skip badge elements and reject known badge/status strings at
        // every extraction step, not just the primary selector.
        // Status Badges & isHot — read BEFORE the name so the exact badge
        // strings this card actually rendered (not just our guessed set)
        // can be excluded from name candidates below. This is what makes
        // the exclusion resilient to Justdial wording we haven't seen yet,
        // instead of only the hardcoded BADGE_TEXT list.
        const badges = await card.locator('span.badge').all();
        const statusTags: string[] = [];
        let isHot = false;
        let originalStatus = "NEW";

        for (const badge of badges) {
          const text = (await badge.innerText()).trim();
          statusTags.push(text);
          if (text.toLowerCase().includes("hot")) {
            isHot = true;
          }
          if (text.toLowerCase() === "read" || text.toLowerCase() === "missed enquiry") {
            originalStatus = text;
          }
        }

        const looksLikeBadge = (t: string) => isJustdialBadgeText(t, statusTags);

        let customerName = "";
        const nameCandidates = card.locator('span.font14.fw-semibold:not(.badge)');
        const nameCandidateCount = await nameCandidates.count();
        for (let n = 0; n < nameCandidateCount; n++) {
          const text = (await nameCandidates.nth(n).innerText()).trim();
          if (text && !looksLikeBadge(text) && !isJustdialDateTimeText(text) && !isJustdialNoiseText(text)) {
            customerName = text;
            break;
          }
        }
        if (!customerName) {
          // CONFIRMED BUG (2026-10-16): the primary selector above is now
          // matching nothing on live cards (markup drifted again), so this
          // full-text fallback is the one actually running. The card's
          // first visible line is now a relative "Yesterday, 03:05 pm"
          // timestamp header (or, on some cards, a "BE THE 1st TO RESPOND"
          // promo banner above that) — not the name. "name is always
          // first" no longer holds. Skip anything that looks like either,
          // not just badge text.
          const cardTextForName = (await card.innerText()).trim();
          customerName = cardTextForName.split("\n").map((l: string) => l.trim()).find((l: string) => l.length > 0 && !looksLikeBadge(l) && !isJustdialDateTimeText(l) && !isJustdialNoiseText(l)) || "";
        }

        if (!customerName) {
          failedCount++;
          if (errors.length < 20) {
            errors.push(`Card ${i + 1}: could not find a customer name at all — Justdial's card markup likely changed, scraper needs a selector update.`);
          }
          continue;
        }

        updateProgress(`Extracting lead ${i + 1}/${totalCount}: ${customerName}`, `Retrieving details for ${customerName}...`);

        try {
          await card.scrollIntoViewIfNeeded();
          await page.waitForTimeout(500);
          await captureScrapeScreenshot(orgId, page);
        } catch (e) {}

        // A card can render collapsed ("Show Details" link, query/source
        // hidden) or already expanded. Only the expanded view has the
        // query/enquiry-source fields below, so expand it first — same as
        // clicking the Call button further down, this is best-effort and
        // never fatal if the link isn't there (card already expanded).
        try {
          const showDetailsLink = card.locator(':text-is("Show Details")').first();
          if ((await showDetailsLink.count()) > 0) {
            await showDetailsLink.click({ timeout: 5000 });
            await page.waitForTimeout(500);
          }
        } catch (e: any) {
          console.warn(`[Justdial Scraper] Could not expand "Show Details" for ${customerName}:`, e.message);
        }

        // Location — same hashed-class fragility as name above, dropped.
        const locEl = card.locator('p.font12.mb-0').first();
        const city = (await locEl.count() > 0) ? (await locEl.innerText()).trim() : "";

        // Category — same.
        const catEl = card.locator('span.font12.fw-medium').first();
        const category = (await catEl.count() > 0) ? (await catEl.innerText()).trim() : "";

        // Date/Time (small text)
        const dateEl = card.locator(
          "p.txt-secondary_717171.small.mb-0, p.color717.small.mb-0",
        );
        const enquiryDateTime =
          (await dateEl.count()) > 0
            ? (await dateEl.first().innerText()).trim()
            : new Date().toISOString();

        // Scrape Intent Score (VERY HIGH, HIGH, etc.)
        let intentScore = "";
        const intentEl = card.locator('.intent-badge');
        if (await intentEl.count() > 0) {
          const rawIntent = await intentEl.first().innerText();
          intentScore = rawIntent.replace(/:/g, "").trim();
          if (intentScore.toLowerCase().includes("high") || intentScore.toLowerCase().includes("very high")) {
            isHot = true;
          }
        }

        // Query & Enquiry Source (resilient lookup)
        let queryText = "";
        let enquirySource = "";
        const queryItems = await card.locator('div.styles_mbItem__9kLwq').all();
        for (const item of queryItems) {
          const labelEl = item.locator('p.font10');
          if (await labelEl.count() > 0) {
            const label = (await labelEl.innerText()).trim().toLowerCase();
            if (label === "query") {
              queryText = (await item.locator('span.font12').innerText()).trim();
            } else if (label === "enquiry source") {
              enquirySource = (await item.locator('span.font12').innerText()).trim();
            }
          }
        }

        // CONFIRMED BUG (2026-10-16): scanning the card's plain text for a
        // phone-looking number before clicking Call used to grab whatever
        // matched first — including a *different* number embedded in the
        // Query line itself ("Rahuul connected via call on 7305005118" is
        // not necessarily the customer's number). The only number that's
        // actually the customer's is the one Justdial reveals from the Call
        // button's own tooltip/popover — always click it, never pattern-
        // match the surrounding card text (Query/source text can contain
        // unrelated numbers).
        let mobile = "";
        // Stored verbatim in rawPayload.innerText for audit/debugging and
        // future name-recovery passes — never used for phone matching.
        const visibleCardText = await card.innerText();

        // Click Call Button to get Phone. Justdial's markup for this control
        // has changed before without warning, so try a few known shapes
        // rather than hard-failing the moment the first one doesn't match.
        const callBtnCandidates = [
          'button[aria-label="Make Call"]',
          'button[aria-label*="Call" i]',
          'a[aria-label*="Call" i]',
          '[class*="call" i] button',
          'button:has(svg[class*="phone" i])',
          'button:has(svg[class*="call" i])',
        ];
        let callBtn = null;
        let callBtnSelectorUsed: string | null = null;
        for (const selector of callBtnCandidates) {
          const candidate = card.locator(selector).first();
          if ((await candidate.count()) > 0) {
            callBtn = candidate;
            callBtnSelectorUsed = selector;
            break;
          }
        }

        if (callBtn) {
          updateProgress(`Extracting lead ${i + 1}/${totalCount}: Clicking Call...`, `Clicking Call button for ${customerName} (matched: ${callBtnSelectorUsed})`);
          await callBtn.click();
          await page.waitForTimeout(1500); // wait for popover rendering
          await captureScrapeScreenshot(orgId, page);

          // Only the tooltip Justdial reveals from this exact click counts
          // as the customer's number — no card-text fallback here, that's
          // the contamination source the bug above came from.
          const tooltip = page.locator('.tooltip-inner').last();
          if ((await tooltip.count()) > 0) {
            const tooltipText = (await tooltip.innerText()).trim();
            const tooltipPhoneMatch = tooltipText.match(/(?:\+?91[-\s]?)?[6-9]\d{9}\b/);
            mobile = tooltipPhoneMatch ? tooltipPhoneMatch[0] : tooltipText;
          }

          if (mobile) {
            updateProgress(`Extracting lead ${i + 1}/${totalCount}: Phone retrieved`, `Retrieved phone number for ${customerName}: ${mobile}`);
          } else {
            updateProgress(`Extracting lead ${i + 1}/${totalCount}: Tooltip missing`, `Warning: call button clicked (${callBtnSelectorUsed}) but no phone number tooltip found for ${customerName}`);
          }
        } else if (!mobile) {
          updateProgress(`Extracting lead ${i + 1}/${totalCount}: Call button missing`, `Warning: no call button matched any known selector for ${customerName}`);
        }

        if (!mobile) {
          console.log(`[Justdial Scraper] Skipping lead ${customerName} because mobile number could not be retrieved.`);
          failedCount++;
          if (errors.length < 20) {
            errors.push(
              `${customerName}: phone not extracted (${callBtn ? `call button matched "${callBtnSelectorUsed}" but no tooltip/number found` : "no call button matched any known selector"}) — Justdial's page markup likely changed and the scraper's selectors need updating.`,
            );
          }
          continue;
        }

        const rawText = visibleCardText;

        leadsData.push({
          customerName,
          mobileNumber: mobile,
          city,
          category,
          queryText: queryText || category,
          enquirySource: enquirySource || "Justdial Web Dashboard",
          enquiryStatus: originalStatus,
          enquiryDateTime,
          jdLeadStatus: originalStatus,
          isHot,
          rawPayload: {
            innerText: rawText,
            scrapedAt: new Date().toISOString(),
            intentScore: intentScore || undefined
          }
        });
      } catch (err) {
        console.error("[Justdial Scraper] Error parsing individual card: ", err);
        failedCount++;
      }
    }

    updateProgress("Ingesting leads into database...", `Parsed ${leadsData.length} records successfully. Running CRM database ingestion...`);

    // 4. Ingest into CRM DB
    for (const lead of leadsData) {
      updateProgress(`Saving lead: ${lead.customerName}`, `Ingesting parsed lead for ${lead.customerName}...`);
      const result = await processJustdialLead(orgId, sysUserId, lead, {
        duplicateHandling: config.duplicateHandling,
        defaultOwnerId: config.defaultOwnerId,
        defaultStage: config.defaultStage,
        salesPoolRoleId: config.salesPoolRoleId,
        hotLeadRoutingEnabled: config.hotLeadRoutingEnabled,
        hotLeadRoleId: config.hotLeadRoleId,
      });

      if (result.ok) {
        if (result.status === "NEW_LEAD") successCount++;
        else if (result.status === "DUPLICATE_UPDATED") updatedCount++;
        else if (result.status === "DUPLICATE_SKIPPED") skippedCount++;
      } else {
        failedCount++;
        const ingestionError = result.error || "Unknown CRM ingestion error";
        console.error(
          `[Justdial Scraper] Failed to ingest lead ${lead.customerName}: ${ingestionError}`,
        );
        if (errors.length < 20) {
          errors.push(`${lead.customerName}: ${ingestionError}`);
        }
      }
    }

    // 5. Complete Log
    await updateImportLog(logId, {
      status: "SUCCESS",
      totalScanned: totalCount,
      newLeads: successCount,
      updatedLeads: updatedCount,
      failedLeads: failedCount + skippedCount,
      errorMessage: errors.length > 0 ? errors.join("; ").substring(0, 500) : null,
    });

    // Update lastSyncedAt on config
    await db.crmLeadSourceJustdialConfig.update({
      where: { orgId },
      data: { lastSyncedAt: new Date() }
    });

    updateScrapeProgress(
      orgId,
      "SUCCESS",
      "Sync Completed",
      `Completed successfully. New: ${successCount}, Updated: ${updatedCount}, Failed/Skipped: ${failedCount}`,
      currentUrl,
      totalCount,
      totalCount,
      scraperLogs
    );

  } catch (err: any) {
    console.error(`[Justdial Scraper] Attempt ${attempt} failed: `, err);

    // Save error screenshot
    try {
      if (browser && page) {
        await captureScrapeScreenshot(orgId, page);
      }
    } catch (ssErr) {
      console.error("[Justdial Scraper] Failed to save error screenshot: ", ssErr);
    }

    updateScrapeProgress(
      orgId,
      "FAILED",
      "Failed: " + (err.message || "Scraper error"),
      `Crawl failure (attempt ${attempt}/${MAX_IMPORT_ATTEMPTS}): ${err.message || "An unknown error occurred"}`,
      currentUrl,
      successCount + updatedCount + failedCount + skippedCount,
      totalCount,
      scraperLogs
    );

    // Caller (runJustdialImport) decides whether this is worth retrying and
    // owns writing the final CrmLeadImportLog row.
    throw err;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

export async function runJustdialImport(orgId: string, sysUserId: string, logId: string) {
  let lastError: any = null;

  for (let attempt = 1; attempt <= MAX_IMPORT_ATTEMPTS; attempt++) {
    try {
      await attemptJustdialImport(orgId, sysUserId, logId, attempt);
      return;
    } catch (err: any) {
      lastError = err;

      // A confirmed expired session won't fix itself on retry — fail fast
      // and tag it so the UI can tell the user there's something to do.
      if (err instanceof CookieExpiredError) break;

      if (attempt < MAX_IMPORT_ATTEMPTS) {
        console.warn(
          `[Justdial Scraper] Attempt ${attempt}/${MAX_IMPORT_ATTEMPTS} failed transiently, retrying in ${RETRY_BACKOFF_MS}ms: ${err.message}`,
        );
        await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS));
      }
    }
  }

  const isCookieExpired = lastError instanceof CookieExpiredError;
  const rawMessage = lastError?.message || "An unknown error occurred during Playwright execution.";
  const errorMessage = isCookieExpired ? `${COOKIE_EXPIRED_TAG} ${rawMessage}` : rawMessage;

  await updateImportLog(logId, {
    status: "FAILED",
    errorMessage,
  });

  throw lastError;
}

export async function testJustdialSession(orgId: string): Promise<{ ok: boolean; title?: string; error?: string }> {
  let browser: any = null;
  try {
    const config = await getJustdialConfig(orgId);
    if (!config) throw new Error("Config not found");

    let cookiesJson = config.cookiesJson;
    if (!cookiesJson || cookiesJson.trim() === "") {
      const localCookiePath = getLocalCookiePath();
      if (fs.existsSync(localCookiePath)) {
        cookiesJson = fs.readFileSync(localCookiePath, "utf8");
      }
    }

    if (!cookiesJson) throw new Error("No cookies set");

    const rawCookies = JSON.parse(cookiesJson);
    const playwrightCookies = rawCookies.map((c: any) => ({
      name: c.name,
      value: c.value,
      domain: c.domain.startsWith(".") ? c.domain : `.${c.domain}`,
      path: c.path || "/",
      expires: c.expirationDate || undefined,
      httpOnly: c.httpOnly || false,
      secure: c.secure || false,
      sameSite: c.sameSite === "no_restriction" || !c.sameSite ? "Lax" : "Lax"
    }));

    const headless = process.env.JUSTDIAL_HEADLESS !== "false";
    const isHeadlessOnlyEnvironment = process.env.NODE_ENV === "production";
    const remoteUrl = process.env.PLAYWRIGHT_SERVICE_URL || process.env.BROWSERLESS_URL;

    if (remoteUrl) {
      browser = await chromium.connectOverCDP(remoteUrl);
    } else {
      const launchArgs = [
        "--disable-http2",
        "--disable-blink-features=AutomationControlled"
      ];

      let runHeadless = headless;
      if (isHeadlessOnlyEnvironment) {
        runHeadless = true;
      } else if (headless) {
        runHeadless = false;
        launchArgs.push("--window-position=4000,0");
        launchArgs.push("--window-size=1280,800");
      }

      browser = await chromium.launch({
        headless: runHeadless,
        args: launchArgs
      });
    }
    const context = await browser.newContext({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 800 }
    });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false,
      });
    });
    await context.addCookies(playwrightCookies);
    const page = await context.newPage();

    try {
      await page.goto(config.dashboardUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
    } catch (e: any) {
      console.warn("[Justdial Session check] page.goto warning/timeout:", e.message);
      await page.waitForTimeout(3000);
    }
    const title = await page.title();
    
    // Check if login fields are visible
    if (await page.locator('input[type="tel"]').count() > 0 && await page.locator('button:has-text("Login")').count() > 0) {
      return { ok: false, error: "Authentication expired. Redirection to login detected." };
    }

    return { ok: true, title };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed session check" };
  } finally {
    if (browser) await browser.close();
  }
}
