import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/accounts-receivable/orders/create/1"); await settle(page); await page.waitForTimeout(800);
await page.locator(".wizard-panel:visible .combo [role=combobox]").first().click(); await page.waitForTimeout(800);
await page.locator("[role=option]:visible").first().click();
for (let i=0;i<5;i++){ await page.locator("[data-wizard-next]:visible").click(); await page.waitForTimeout(500);} 
console.log(await page.evaluate(()=>{const g=document.querySelector("[data-ow-summary] .definition-grid"); const c=getComputedStyle(g); return [g.className,c.gap,c.gridTemplateColumns, ...[...g.children].map(e=>{const r=e.getBoundingClientRect();return e.className+" "+Math.round(r.left)+" "+Math.round(r.width)+" "+Math.round(r.height)})].join("\n")}));
await browser.close();
