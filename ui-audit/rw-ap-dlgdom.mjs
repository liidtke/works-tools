import { open, settle, BASE } from "./rw-lib.mjs";
const [url, text] = process.argv.slice(2);
const { browser, page } = await open({});
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(1500);
await page.getByRole("button", { name: new RegExp(text) }).first().click(); await page.waitForTimeout(1500);
console.log(await page.evaluate(() => [...document.querySelectorAll("dialog input:not([type=hidden]), dialog select, dialog textarea")].map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.tagName}.${e.className} name=${e.name} h=${Math.round(r.height)} fs=${c.fontSize} pad=${c.padding} bw=${c.borderTopWidth}`; }).join("\n")));
await browser.close();
