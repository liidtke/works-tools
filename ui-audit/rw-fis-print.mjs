import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url] = process.argv.slice(2);
const { browser, page } = await open({});
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(1500);
await page.emulateMedia({ media: "print" });
await page.screenshot({ path: `out/rw/${name}.png`, fullPage: true });
await browser.close();
