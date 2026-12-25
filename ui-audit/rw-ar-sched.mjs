import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light", w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + "/accounts-receivable/orders/2"); await settle(page); await page.waitForTimeout(2500);
await page.locator("#order-contract-panel button:has-text('Adicionar'), #order-contract-panel button:has-text('Editar')").first().click();
await page.waitForSelector("#receivable-schedule-dialog[open]"); await page.waitForTimeout(800);
await page.screenshot({ path: `out/rw/ar-sched-${w}-${theme}.png` });
if (process.argv[4] === "save") {
  await page.click("#receivable-schedule-dialog button[type=submit], button[form=receivable-schedule]");
  await page.waitForTimeout(1500);
}
console.log(page.errs); await browser.close();
