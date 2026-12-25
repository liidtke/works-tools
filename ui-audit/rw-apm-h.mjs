import { open, settle, BASE } from "./rw-lib.mjs";
const [url, theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3000);
console.log(await page.evaluate(() => [...document.querySelectorAll("main h2, main h3")].map(e => `${e.tagName} ${getComputedStyle(e).fontSize} x=${Math.round(e.getBoundingClientRect().left)} [${e.closest("[class]")?.className.slice(0,30)}] ${e.textContent.trim().slice(0,30)}`).join("\n")));
await browser.close();
