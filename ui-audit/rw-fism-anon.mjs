import { chromium } from "playwright";
const [name, url, theme = "light"] = process.argv.slice(2);
const b = await chromium.launch(); 
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1", isMobile: true, hasTouch: true, colorScheme: theme });
const page = await ctx.newPage(); await page.goto("http://localhost:5168" + url); await page.waitForTimeout(1200);
console.log(await page.evaluate(() => document.documentElement.scrollWidth + " h=" + document.documentElement.scrollHeight));
await page.screenshot({ path: `out/rw/${name}.png`, fullPage: true }); await b.close();
