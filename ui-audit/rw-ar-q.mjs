import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/accounts-receivable/orders/create/1"); await settle(page); await page.waitForTimeout(800);
await page.locator(".wizard-panel:visible .combo [role=combobox]").first().click(); await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click();
for (let i=0;i<5;i++){ await page.locator("[data-wizard-next]:visible").click(); await page.waitForTimeout(500);} 
console.log(await page.evaluate(()=>{const e=document.querySelector("[data-ow-summary] .definition-wide"); const c=getComputedStyle(e); return [e.className,e.matches(".wizard-shell .definition-grid > .definition-wide:last-child"), c.gridColumnStart, c.gridColumnEnd, e.parentElement.lastElementChild===e]}));
await browser.close();
