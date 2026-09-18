import { chromium } from "playwright";

const base = "http://localhost:3000";
const HR_EMAIL = process.env.HR_TEST_EMAIL || "hr@adarshshipping.in";
const HR_PASSWORD = process.env.HR_TEST_PASSWORD || "password@123";

const ROUTES = [
  // AMS core appraisal workflow
  "/ams", "/ams/appraisals", "/ams/cycles", "/ams/criteria", "/ams/slabs",
  "/ams/extensions", "/ams/arrears", "/ams/analytics", "/ams/history",
  "/ams/settings", "/ams/my-appraisal", "/ams/my-reviews", "/ams/pms",
  "/ams/assets",
  // KPI system
  "/ams/kpi", "/ams/kpi/definitions", "/ams/kpi/catalogue", "/ams/kpi/periods",
  "/ams/kpi/scores", "/ams/kpi/manual", "/ams/kpi/policy", "/ams/kpi/eom",
  "/ams/kpi/integrity", "/ams/kpi/appraisal", "/ams/my-performance",
];

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

// login
await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
await page.locator('input[name="email"]').waitFor({ state: "visible", timeout: 15000 });
await page.locator("input, button").evaluateAll((els) => els.forEach((e) => e.removeAttribute("disabled")));
await page.locator('input[name="email"]').fill(HR_EMAIL);
await page.locator('input[name="password"]').fill(HR_PASSWORD);
await page.getByRole("button", { name: "Log in →" }).click();
await page.waitForURL((u) => !/\/login/.test(u.toString()), { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1500);
if (/\/login/.test(page.url())) { console.error("LOGIN FAILED"); process.exit(1); }
console.log("logged in\n");

const report = [];
for (const route of ROUTES) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedReq = [];
  const onC = (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); };
  const onP = (e) => pageErrors.push(String(e).slice(0, 200));
  const onR = (r) => { const s = r.status(); if (s >= 400 && !r.url().includes("/_next/")) failedReq.push(`${s} ${r.url().replace(base, "")}`); };
  page.on("console", onC); page.on("pageerror", onP); page.on("response", onR);

  let status = 0;
  try {
    const resp = await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    status = resp?.status() ?? 0;
    await page.waitForTimeout(1800);
  } catch (e) {
    pageErrors.push(`nav: ${String(e).slice(0, 150)}`);
  }

  const info = await page.evaluate(() => {
    const main = document.querySelector("main main") || document.querySelector("main") || document.body;
    const txt = (main.innerText || "").trim();
    const errBoundary = /something went wrong|application error|Unhandled Runtime Error|Digest:/i.test(document.body.innerText);
    const h1 = document.querySelector("h1,h2")?.innerText?.trim() || "";
    // crude overlap / clipping sniff: any element wider than viewport
    let overflowX = false;
    if (document.documentElement.scrollWidth > window.innerWidth + 4) overflowX = true;
    return { len: txt.length, snippet: txt.slice(0, 90).replace(/\s+/g, " "), errBoundary, h1, overflowX, title: document.title };
  });

  page.off("console", onC); page.off("pageerror", onP); page.off("response", onR);

  const problems = [];
  if (status && status >= 400) problems.push(`HTTP ${status}`);
  if (info.errBoundary) problems.push("ERROR BOUNDARY");
  if (info.len < 40) problems.push(`thin content (${info.len} chars)`);
  if (info.overflowX) problems.push("horizontal overflow");
  if (consoleErrors.length) problems.push(`console: ${consoleErrors.length}`);
  if (pageErrors.length) problems.push(`pageerror: ${pageErrors.length}`);
  if (failedReq.length) problems.push(`net: ${failedReq.length}`);

  const flag = problems.length ? "  ⚠" : "  ok";
  console.log(`${flag}  ${route.padEnd(26)} [${status}] "${info.h1 || info.snippet}"${problems.length ? "  — " + problems.join(", ") : ""}`);
  if (consoleErrors.length) consoleErrors.forEach((e) => console.log(`        console: ${e}`));
  if (pageErrors.length) pageErrors.forEach((e) => console.log(`        pageerror: ${e}`));
  if (failedReq.length) failedReq.slice(0, 4).forEach((e) => console.log(`        net: ${e}`));
  report.push({ route, status, ...info, consoleErrors, pageErrors, failedReq });
}

await browser.close();
const bad = report.filter((r) => r.status >= 400 || r.errBoundary || r.len < 40 || r.consoleErrors.length || r.pageErrors.length || r.failedReq.length || r.overflowX);
console.log(`\n${report.length - bad.length}/${report.length} routes clean.`);
if (bad.length) { console.log("problem routes:", bad.map((b) => b.route).join(", ")); process.exit(1); }
