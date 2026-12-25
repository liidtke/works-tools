import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/accounts-receivable/orders/2"); await settle(page); await page.waitForTimeout(4000);
await page.locator("text=Adicionar vínculo").first().click(); await page.waitForTimeout(1200);
await page.screenshot({ path: "out/rw/ar-link.png" });
console.log(page.errs); await browser.close();
