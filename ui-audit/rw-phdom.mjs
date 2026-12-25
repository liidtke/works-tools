import { open, settle, BASE } from "./rw-lib.mjs";
const [url, sel] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.tagName}.${e.className.toString().slice(0,40)} y=${Math.round(r.top+scrollY)} h=${Math.round(r.height)} x=${Math.round(r.left)} w=${Math.round(r.width)} disp=${c.display} dir=${c.flexDirection} pos=${c.position}`; }).join("\n"), sel));
await browser.close();
