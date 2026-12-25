import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/accounts-payable/create"); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate(() => [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea")].filter(e => e.getBoundingClientRect().height > 0).slice(0, 8).map(e => { const c = getComputedStyle(e); return `${e.tagName}.${e.className.toString().slice(0,28)} ${e.getAttribute("role")||e.type} fs=${c.fontSize} h=${Math.round(e.getBoundingClientRect().height)} bd=${c.borderTopColor}`; }).join("\n")));
await browser.close();
