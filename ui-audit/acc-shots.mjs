import { launch, context, settle, BASE } from "./lib/session.mjs";
const pages = JSON.parse(process.env.PAGES);
const tag = process.env.TAG || "a";
const { browser } = await launch();
const ctx = await context(browser, process.env.W || "desktop", "light");
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", e => errs.push(e.message));
for (const [name, url, click] of pages) {
  await page.goto(BASE + url); await settle(page);
  if (click) { await page.click(click).catch(e => errs.push(name + " click " + e.message)); await settle(page); }
  await page.screenshot({ path: `out/acc-${tag}-${name}.png`, fullPage: true });
}
console.log(errs);
await browser.close();
