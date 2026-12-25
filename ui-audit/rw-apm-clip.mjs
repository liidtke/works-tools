// node rw-apm-clip.mjs name url selector [theme]  -> screenshot of element
import { open, settle, BASE } from "./rw-lib.mjs";
const [name,url,sel,theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3500);
const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded();
await page.evaluate(()=>document.querySelectorAll(".page-hero__actions").forEach(e=>e.style.display="none"));
await el.screenshot({ path: `out/rw/${name}.png` });
console.log(await page.evaluate(()=>document.documentElement.scrollWidth));
await browser.close();
