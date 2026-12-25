import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light", save] = process.argv.slice(2);
const { browser, page } = await open({ theme, w: "phone" });
await page.goto(BASE + "/accounts-receivable/orders/create"); await settle(page); await page.waitForTimeout(800);
const shot = async (n) => { await page.waitForTimeout(700); await page.screenshot({ path: `out/rw/mb-ow-${theme}-${n}.png`, fullPage: true }); console.log(n, await page.evaluate(() => document.documentElement.scrollWidth)); };
await shot("1");
await page.locator("#order-catalog a, #order-catalog button, #order-catalog [data-catalog-card]").first().click();
await settle(page); await page.waitForTimeout(1200);
await shot("2");
await page.locator("[data-wizard-panel]:visible .combo [role=combobox], .wizard-panel:visible .combo [role=combobox]").first().click();
await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click();
await page.waitForTimeout(500);
for (let i = 0; i < 8; i++) {
  const next = page.locator("[data-wizard-next]:visible");
  if (!(await next.count())) break;
  await next.click(); await page.waitForTimeout(800);
  const cur = await page.locator("[data-wizard]").getAttribute("data-current");
  await shot(String(Number(cur) + 1));
}
console.log(page.errs); await browser.close();
