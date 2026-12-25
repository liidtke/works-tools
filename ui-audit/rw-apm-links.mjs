import { open, settle, BASE } from "./rw-lib.mjs";
const [url,sel="main a[href]"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2000);
console.log((await page.$$eval(sel, as => as.map(a => a.getAttribute("href")+" | "+a.textContent.trim().slice(0,30)))).join("\n"));
await browser.close();
