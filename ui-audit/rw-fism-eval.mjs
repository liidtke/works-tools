import { open, settle, BASE } from "./rw-lib.mjs";
const [url, js] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate(js));
await browser.close();
