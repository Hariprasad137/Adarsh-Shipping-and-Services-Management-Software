import { chromium } from "playwright";
const base = "http://localhost:3000";

const ACCOUNTS = [
  { role: "EMPLOYEE", email: "raviranganathan1971@gmail.com" },
  { role: "MANAGER", email: "mohandineshan@gmail.com" },
  { role: "HR (non-admin)", email: "purushothaman.v@adarshshipping.in" },
];
const PW = "password@123";

const SHOULD_LOAD = ["/ams", "/ams/my-appraisal", "/ams/my-reviews", "/ams/my-performance", "/ams/kpi/policy"];
const ADMIN_ONLY = ["/ams/kpi/definitions", "/ams/kpi/periods", "/ams/kpi/demo"];

const browser = await chromium.launch({ headless: true });
let failures = 0;

for (const acct of ACCOUNTS) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
  await page.locator('input[name="email"]').waitFor({ state: "visible", timeout: 15000 });
  await page.locator("input, button").evaluateAll((els) => els.forEach((e) => e.removeAttribute("disabled")));
  await page.locator('input[name="email"]').fill(acct.email);
  await page.locator('input[name="password"]').fill(PW);
  await page.getByRole("button", { name: "Log in →" }).click();
  await page.waitForURL((u) => !/\/login/.test(u.toString()), { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const loggedIn = !/\/login/.test(page.url());
  console.log(`\n── ${acct.role}  (${acct.email})  ${loggedIn ? "logged in" : "LOGIN FAILED"}`);
  if (!loggedIn) { failures++; await ctx.close(); continue; }

  for (const route of SHOULD_LOAD) {
    const errs = [];
    const onC = (m) => m.type() === "error" && errs.push(m.text().slice(0, 140));
    const onP = (e) => errs.push("pageerror: " + String(e).slice(0, 140));
    page.on("console", onC); page.on("pageerror", onP);
    const resp = await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    await page.waitForTimeout(1400);
    const st = resp?.status() ?? 0;
    const bad = await page.evaluate(() => /something went wrong|Unhandled Runtime Error|Digest:/i.test(document.body.innerText));
    const bodyLen = await page.evaluate(() => (document.querySelector("main")?.innerText || "").trim().length);
    page.off("console", onC); page.off("pageerror", onP);
    const ok = st < 400 && !bad && bodyLen > 40 && errs.length === 0 && !/\/login/.test(page.url());
    if (!ok) failures++;
    console.log(`   ${ok ? "ok " : "⚠  "} ${route.padEnd(22)} [${st}]${errs.length ? " " + errs.join(" | ") : ""}${bad ? " ERROR-BOUNDARY" : ""}${bodyLen <= 40 ? " thin" : ""}`);
  }

  for (const route of ADMIN_ONLY) {
    const resp = await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    await page.waitForTimeout(1000);
    const url = page.url();
    const st = resp?.status() ?? 0;
    // Expect: redirect away, or 403/blocked — NOT a working admin page.
    const leaked = url.includes(route) && st < 400 &&
      await page.evaluate(() => !!document.querySelector("form input[name='code'], button")); // create-form present
    const denied = !url.includes(route) || st === 403 || await page.evaluate(() => /not permitted|forbidden|unauthor/i.test(document.body.innerText));
    if (leaked && !denied) { failures++; console.log(`   ⚠  ${route.padEnd(22)} REACHABLE by ${acct.role} — expected denied`); }
    else console.log(`   ok  ${route.padEnd(22)} correctly gated (→ ${url.replace(base, "")})`);
  }
  await ctx.close();
}

await browser.close();
console.log(`\n${failures === 0 ? "ALL ROLE CHECKS PASSED" : failures + " role check failure(s)"}`);
process.exit(failures === 0 ? 0 : 1);
