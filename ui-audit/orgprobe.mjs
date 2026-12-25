// Counts table rows / cards on data-heavy lists for one organization (WORKS_ORG).
import { launch, context, settle, BASE } from "./lib/session.mjs";

const { browser, org } = await launch();
const ctx = await context(browser);
const page = await ctx.newPage();
const out = {};
for (const url of ["/accounts-payable", "/accounts-payable/installments", "/accounts-payable/payments", "/accounts-receivable/orders", "/service-requests", "/persons", "/products", "/inventory", "/teams", "/companies", "/accounting"]) {
  await page.goto(BASE + url);
  await settle(page);
  await page.waitForTimeout(800);
  out[url] = await page.locator("main table tbody tr, main .list-cards .card").count();
}
console.log(org, JSON.stringify(out));
await browser.close();
