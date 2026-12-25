import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/accounts-receivable/receipts/create?installmentIds=MQ%3D%3D"); await settle(page); await page.waitForTimeout(800);
await page.locator("#receipt-entity-input").click(); await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click(); await page.waitForTimeout(300);
await page.locator("button:has-text('Registrar'):not([disabled])").click(); await page.waitForTimeout(2500);
console.log(page.url()); console.log((await page.locator("main").innerText()).slice(0,300));
await browser.close();
