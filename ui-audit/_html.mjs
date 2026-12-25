import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const ctx = await context(browser, "desktop", "light");
const page = await ctx.newPage();
await page.goto(BASE + process.argv[2]); await settle(page);
console.log(await page.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => e.outerHTML.slice(0,200)).join("\n---\n"), process.argv[3]));
await browser.close();
