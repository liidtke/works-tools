import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const ctx = await context(browser, "desktop", "light");
const page = await ctx.newPage();
await page.goto(BASE+"/request-categories/create"); await settle(page);
await page.evaluate(() => { document.querySelectorAll("*").forEach(e => { if (e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY !== "visible") e.scrollTop = 99999; }); window.scrollTo(0, 99999); });
await page.waitForTimeout(300);
await page.screenshot({ path: "out/rc-bottom.png" });
await browser.close();
