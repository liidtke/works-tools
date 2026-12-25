// node rw-clip.mjs <name> <url> x y w h [theme] [phone]
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, x, y, w, h, theme = "light", ph] = process.argv.slice(2);
const { browser, page } = await open({ theme, w: ph ? "phone" : "desktop" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(1200);
await page.screenshot({ path: `out/rw/${name}.png`, clip: { x: +x, y: +y, width: +w, height: +h } });
await browser.close();
