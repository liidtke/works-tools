import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/accounts-receivable/orders/create/1"); await settle(page); await page.waitForTimeout(800);
await page.locator(".wizard-panel:visible .combo [role=combobox]").first().click(); await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click();
await page.locator("[data-wizard-next]:visible").click(); await page.waitForTimeout(700);
await page.locator(".wizard-panel:visible .combo [role=combobox]").first().click(); await page.waitForTimeout(900);
await page.locator("[role=option]:visible").first().click(); await page.waitForTimeout(600);
for (let i=0;i<4;i++){ await page.locator("[data-wizard-next]:visible").click(); await page.waitForTimeout(600);} 
await page.locator("[data-wizard-save]").click(); await page.waitForTimeout(2500);
console.log(page.url());
console.log(await page.locator("#create-message").innerText());
await page.screenshot({path:"out/rw/ow-save.png"});
await browser.close();
