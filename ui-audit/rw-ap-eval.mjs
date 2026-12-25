import { open, settle, BASE } from "./rw-lib.mjs";
const [url, expr, w="desktop", theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
console.log(JSON.stringify(await page.evaluate(expr)));
await browser.close();
