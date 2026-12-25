import { open, settle, BASE } from "./rw-lib.mjs";
const [url, wpx] = process.argv.slice(2);
const { browser, page } = await open({});
await page.setViewportSize({ width: +wpx, height: 800 });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate(() => [...document.querySelectorAll("td.action-cell")].slice(0, 3).map(td => { const kids = [...td.querySelectorAll(".btn, a")]; return kids.map(k => Math.round(k.getBoundingClientRect().top)).join(",") + " w=" + Math.round(td.getBoundingClientRect().width); }).join(" | ")));
await page.screenshot({ path: "out/rw/narrow.png" });
await browser.close();
