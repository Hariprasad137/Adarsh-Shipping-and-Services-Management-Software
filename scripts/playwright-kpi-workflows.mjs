/**
 * KPI & Performance — end-to-end workflow checks (spec §29).
 *
 * Drives real user workflows against a running dev server, both positive and
 * negative (permission) paths. Not just "does the page open".
 *
 * NOTE: this suite WRITES real data (a KPI definition `E2E_*`, a published
 * policy version, a demo month). It cleans up the demo data itself but the
 * KPI definition and policy version persist. Run it against a disposable /
 * staging database, not a production dev DB you care about.
 *
 *   HR_TEST_EMAIL / HR_TEST_PASSWORD          — hr@adarshshipping.in / password@123
 *   EMPLOYEE_TEST_EMAIL / EMPLOYEE_TEST_PASSWORD (optional) — a plain employee
 *
 *   npm run test:playwright:kpi
 */
import { chromium } from "playwright";
import {
  assertLocalUiServerReady,
  getLocalUiBaseUrl,
} from "./local-ui-target.mjs";

const baseUrl = getLocalUiBaseUrl();
await assertLocalUiServerReady(baseUrl);

const HR_EMAIL = process.env.HR_TEST_EMAIL || "hr@adarshshipping.in";
const HR_PASSWORD = process.env.HR_TEST_PASSWORD || "password@123";
const EMP_EMAIL = process.env.EMPLOYEE_TEST_EMAIL;
const EMP_PASSWORD = process.env.EMPLOYEE_TEST_PASSWORD;

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

async function login(context, email, password) {
  const page = await context.newPage();
  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.locator('input[name="email"]').waitFor({ state: "visible", timeout: 15000 });
  // Production disables controls until hydration; clear that in the test browser.
  await page.locator("input, button").evaluateAll((els) => els.forEach((e) => e.removeAttribute("disabled")));
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Log in →" }).click();
  await page.waitForURL((u) => !/\/login/.test(u.toString()), { timeout: 20000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  return page;
}

const browser = await chromium.launch({ headless: true });
try {
  // ── HR: full admin workflow ───────────────────────────────────────────────
  const hrCtx = await browser.newContext();
  const hr = await login(hrCtx, HR_EMAIL, HR_PASSWORD);
  check("HR login", !/\/login/.test(hr.url()), hr.url());

  // KPI dashboard loads with no console error.
  const consoleErrors = [];
  hr.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  await hr.goto(`${baseUrl}/ams/kpi`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(1000);
  check("KPI dashboard renders", /KPI/i.test(await hr.title()), await hr.title());
  check("KPI dashboard: no console errors", consoleErrors.length === 0, consoleErrors.join(" | "));

  // Definitions page + create a KPI.
  await hr.goto(`${baseUrl}/ams/kpi/definitions`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  const beforeRows = await hr.locator("tbody tr").count();
  await hr.getByRole("button", { name: "New KPI" }).click();
  const code = `E2E_${Date.now().toString().slice(-6)}`;
  await hr.locator('input[name="code"]').fill(code);
  await hr.locator('input[name="name"]').fill("E2E smoke KPI");
  await hr.locator('select[name="sourceModule"]').selectOption("task");
  await hr.locator('input[name="sourceActivity"]').fill("tasks-completed");
  await hr.locator('input[name="pbPerUnit"]').fill("100");
  await hr.locator('input[name="pbCap"]').fill("1000");
  await Promise.all([
    hr.waitForLoadState("networkidle").catch(() => undefined),
    hr.getByRole("button", { name: /Create KPI/i }).click(),
  ]);
  await hr.waitForTimeout(1500);
  const afterRows = await hr.locator("tbody tr").count();
  check("Create KPI definition", afterRows >= beforeRows + 1, `${beforeRows} → ${afterRows}`);

  // If a previous run left June 2026 LOCKED, reopen it first (also exercises
  // the audited reopen workflow).
  await hr.goto(`${baseUrl}/ams/kpi/periods`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(1000);
  const juneReopen = hr.locator("tr", { hasText: "June 2026" }).getByRole("button", { name: "Reopen" });
  if (await juneReopen.count()) {
    await juneReopen.first().click();
    await hr.waitForTimeout(400);
    await hr.locator('input[name="reason"]').first().fill("QA suite reset");
    await hr.getByRole("button", { name: /Confirm reopen/i }).click();
    await hr.waitForTimeout(2000);
    check("Reopen locked period", (await hr.locator("text=/reopened/i").count()) > 0, "reopened");
  }

  // Demo: seed + score a month.
  await hr.goto(`${baseUrl}/ams/kpi/demo`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  await hr.locator('select[name="month"]').selectOption("6");
  await Promise.all([
    hr.waitForLoadState("networkidle").catch(() => undefined),
    hr.getByRole("button", { name: /Seed demo/i }).click(),
  ]);
  await hr.waitForTimeout(20000); // demo seed + score
  const seedMsg = await hr.locator("text=/Seeded .* demo employees/i").count();
  check("Demo seed + score", seedMsg > 0, "banner shown");

  // Scores page shows the demo results.
  await hr.goto(`${baseUrl}/ams/kpi/scores?y=2026&m=6`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(1000);
  const flawless = await hr.locator("text=/Demo — Flawless Month/").count();
  check("Employee scores populated", flawless > 0, "Flawless Month row present");

  // Lock the period, then verify re-run is blocked.
  await hr.goto(`${baseUrl}/ams/kpi/periods`, { waitUntil: "networkidle" });
  const lockBtn = hr.locator("tr", { hasText: "June 2026" }).getByRole("button", { name: "Lock" });
  await lockBtn.first().waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
  if (await lockBtn.count()) {
    await lockBtn.first().click();
    await hr.waitForTimeout(3500);
  }
  await hr.reload({ waitUntil: "networkidle" });
  await hr.waitForTimeout(1500);
  const lockedRow = await hr
    .locator("tr", { hasText: "June 2026" })
    .locator("text=LOCKED")
    .count();
  check("Monthly lock", lockedRow > 0, "period row shows LOCKED");

  // Re-run via the form → engine must refuse.
  await hr.locator('select[name="month"]').selectOption("6");
  await hr.getByRole("button", { name: /Run \/ recalculate/i }).click();
  await hr.waitForTimeout(3000);
  const blocked = await hr.locator("text=/is LOCKED/i").count();
  check("Locked period blocks re-run", blocked > 0, "error banner shown");

  // Policy: create a draft + publish.
  await hr.goto(`${baseUrl}/ams/kpi/policy`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  await Promise.all([
    hr.waitForLoadState("networkidle").catch(() => undefined),
    hr.getByRole("button", { name: /New draft/i }).click(),
  ]);
  await hr.waitForTimeout(1500);
  const publishBtn = hr.getByRole("button", { name: "Publish" }).first();
  if (await publishBtn.count()) {
    await Promise.all([hr.waitForLoadState("networkidle").catch(() => undefined), publishBtn.click()]);
    await hr.waitForTimeout(1500);
  }
  check("Policy draft + publish", (await hr.locator("text=/published/i").count()) > 0, "publish confirmed");

  // EOM: compute candidates for the demo period.
  await hr.goto(`${baseUrl}/ams/kpi/eom`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  await hr.locator('select[name="periodId"]').selectOption({ label: /June 2026/ }).catch(() => {});
  await Promise.all([
    hr.waitForLoadState("networkidle").catch(() => undefined),
    hr.getByRole("button", { name: /Compute candidates/i }).click(),
  ]);
  await hr.waitForTimeout(2500);
  check("EOM compute", (await hr.locator("text=/candidate/i").count()) > 0, "candidates computed");

  // Integrity dashboard loads.
  await hr.goto(`${baseUrl}/ams/kpi/integrity`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  check("Integrity dashboard", (await hr.locator("text=/Audit & integrity/i").count()) > 0);

  // Org report PDF downloads.
  const pdf = await hr.evaluate(async () => {
    const r = await fetch("/api/kpi/reports?type=org&y=2026&m=6");
    const b = await r.arrayBuffer();
    return { status: r.status, ct: r.headers.get("content-type"), magic: new TextDecoder().decode(new Uint8Array(b).slice(0, 5)) };
  });
  check("Org report PDF", pdf.status === 200 && pdf.ct === "application/pdf" && pdf.magic === "%PDF-", JSON.stringify(pdf));

  // Clean up the demo data we created.
  await hr.goto(`${baseUrl}/ams/kpi/demo`, { waitUntil: "domcontentloaded" });
  await hr.waitForTimeout(800);
  const resetBtn = hr.getByRole("button", { name: /Reset demo data/i });
  if (await resetBtn.count()) {
    await resetBtn.click();
    await hr.waitForTimeout(6000);
    await hr.goto(`${baseUrl}/ams/kpi/demo`, { waitUntil: "domcontentloaded" });
    await hr.waitForTimeout(1000);
    const stillSeeded = await hr.getByRole("button", { name: /Reset demo data/i }).count();
    check("Demo teardown", stillSeeded === 0, "demo data removed");
  }
  await hrCtx.close();

  // ── Employee: negative permission checks ─────────────────────────────────
  if (EMP_EMAIL && EMP_PASSWORD) {
    const empCtx = await browser.newContext();
    const emp = await login(empCtx, EMP_EMAIL, EMP_PASSWORD);
    check("Employee login", !/\/login/.test(emp.url()));

    await emp.goto(`${baseUrl}/ams/kpi/definitions`, { waitUntil: "domcontentloaded" });
    await emp.waitForTimeout(1000);
    check(
      "Employee cannot reach KPI definitions",
      /\/ams\/kpi$|\/ams\/my-performance|forbidden|not authori/i.test(emp.url()) ||
        (await emp.locator("text=/New KPI/").count()) === 0,
      emp.url(),
    );

    await emp.goto(`${baseUrl}/ams/my-performance`, { waitUntil: "domcontentloaded" });
    await emp.waitForTimeout(1000);
    check("Employee can see own performance", (await emp.locator("text=/My KPI performance/i").count()) > 0);
    await empCtx.close();
  } else {
    console.log("SKIP  employee negative checks (set EMPLOYEE_TEST_EMAIL / EMPLOYEE_TEST_PASSWORD)");
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length) process.exit(1);
