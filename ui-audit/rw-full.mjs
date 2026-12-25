// full-page style capture w/ sticky/fixed neutralised: node rw-full.mjs name url [w] [theme]
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, w = "desktop", theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page);
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 100)); } window.scrollTo(0,0); });
await page.waitForTimeout(3000);
await page.addStyleTag({ content: ".site-masthead,.section-nav{position:static!important}" });
await page.screenshot({ path: `out/rw/${name}.png`, fullPage: true });
console.log(page.errs); await browser.close();
