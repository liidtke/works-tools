import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + process.argv[2]); await settle(page);
console.log(await page.evaluate(() => [...document.querySelectorAll(".page-content > div")].map(e => e.outerHTML.slice(0,200) + " | " + getComputedStyle(e).margin + " " + getComputedStyle(e).padding).join("\n")));
await browser.close();
