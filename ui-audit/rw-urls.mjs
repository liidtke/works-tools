import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch(); const ctx = await context(browser); const page = await ctx.newPage();
page.on("request", r => /\.(css|js)/.test(r.url()) && console.log(r.url()));
await page.goto(BASE + "/service-requests"); await settle(page); await browser.close();
