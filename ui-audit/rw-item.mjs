import { open, settle, BASE } from "./rw-lib.mjs";
const theme = process.argv[2] || "light";
const { browser, page } = await open({ theme });
await page.goto(BASE + "/accounts-payable/3"); await settle(page); await page.waitForTimeout(1500);
const f = page.locator("#document-item-add").first();
await f.scrollIntoViewIfNeeded();
await page.locator("#items").screenshot({ path: "out/rw/item-add2.png" });
console.log(await page.evaluate(() => { const f = document.querySelector("#document-item-add"); return f ? f.outerHTML.slice(0, 1800) : "none"; }));
await browser.close();
