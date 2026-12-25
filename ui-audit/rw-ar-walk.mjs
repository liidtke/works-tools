import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light", w = "desktop", save] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + "/accounts-receivable/orders/create"); await settle(page); await page.waitForTimeout(600);
const shot = async (n) => { await page.waitForTimeout(600); await page.screenshot({ path: `out/rw/ow-${w}-${theme}-${n}.png`, fullPage: true }); };
await page.locator("#order-catalog a, #order-catalog button, #order-catalog [data-catalog-card]").first().click();
await settle(page); await page.waitForTimeout(1200);
await shot("2");
await page.locator("[data-wizard-panel]:visible .combo [role=combobox], .wizard-panel:visible .combo [role=combobox]").first().click();
await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click();
await page.waitForTimeout(500);
console.log(await page.locator("[data-wizard]").getAttribute("data-current"));
for (let i = 0; i < 8; i++) {
  const next = page.locator("[data-wizard-next]:visible");
  if (!(await next.count())) break;
  await next.click(); await page.waitForTimeout(800);
  const cur = await page.locator("[data-wizard]").getAttribute("data-current");
  await shot(String(Number(cur) + 1));
}
if (save) { await page.locator("[data-wizard-save]").click(); await page.waitForTimeout(2500); console.log(page.url()); }
console.log(page.errs); await browser.close();
