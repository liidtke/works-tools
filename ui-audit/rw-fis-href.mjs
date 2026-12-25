import { open, settle, BASE } from "./rw-lib.mjs";
const [url, sel] = process.argv.slice(2);
const { browser, page } = await open({});
await page.goto(BASE + url); await settle(page);
console.log(await page.evaluate(s => [...document.querySelectorAll(s)].map(a => a.getAttribute("href")).join("\n"), sel));
await browser.close();
