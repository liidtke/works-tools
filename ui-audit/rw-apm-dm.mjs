import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/accounts-payable/3"); await settle(page); await page.waitForTimeout(3000);
await page.locator('button:has-text("Editar dados")').first().click(); await page.waitForTimeout(1800);
console.log(await page.evaluate(()=>[...document.querySelectorAll("dialog[open] :is(input:not([type=hidden]),select,textarea,.btn)")].map(e=>e.tagName+"."+e.className.toString().slice(0,20)+" h="+Math.round(e.getBoundingClientRect().height)).join("\n")));
await browser.close();
