import { open, settle, BASE } from "./rw-lib.mjs";
const w = process.argv[2] || "phone";
const { browser, page } = await open({ w });
await page.goto(BASE + "/accounts-receivable/orders/4"); await settle(page); await page.waitForTimeout(2500);
await page.locator("#order-contract-panel button:has-text('Adicionar')").first().click(); await page.waitForTimeout(1200);
console.log(await page.evaluate(() => [...document.querySelectorAll("#receivable-installments :is(input,select,.input-group,.currency,[class*=currency])")].map(e => { const r = e.getBoundingClientRect(); return `${e.tagName}.${e.className.toString().slice(0,40)} h=${Math.round(r.height)} w=${Math.round(r.width)}`; }).join("\n")));
await browser.close();
