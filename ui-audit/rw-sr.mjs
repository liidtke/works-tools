import { launch, context, settle, BASE } from "./lib/session.mjs";
const theme = process.argv[2] || "light";
const { browser } = await launch();
const ctx = await context(browser, "desktop", theme);
const page = await ctx.newPage();
await page.goto(BASE + "/service-requests/1"); await settle(page);
// open Mais ações
const more = page.locator(".page-hero >> text=Mais ações").first();
await more.click(); await page.waitForTimeout(400);
await page.screenshot({ path: "out/rw/sr-more.png", clip: {x:0,y:0,width:1440,height:600} });
await page.keyboard.press("Escape");
// scroll through to trigger lazy
for (const y of [1500, 2500, 3500, 4500]) { await page.evaluate(y => window.scrollTo(0,y), y); await page.waitForTimeout(500); }
await settle(page);
await page.screenshot({ path: "out/rw/sr-bottom.png", fullPage: true });
await page.evaluate(() => (document.scrollingElement||document.body).scrollTo(0, 1200)); await page.waitForTimeout(500);
await page.screenshot({ path: "out/rw/sr-sticky.png" });
console.log(await page.evaluate(() => [...document.querySelectorAll("[id]")].filter(e=>e.matches("section,div")).slice(0,40).map(e=>e.tagName+"#"+e.id).join(" ")));
await browser.close();
