import { launch, context, settle, BASE } from "./lib/session.mjs";
const tag = process.argv[2] || "now";
const { browser } = await launch();
const ctx = await context(browser, "desktop", "light");
for (const [name, url] of [["edit", "/request-categories/1/edit"], ["proto", "/dev/design-system/request-category-create"]]) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  const r = await page.goto(BASE + url);
  await settle(page);
  console.log(name, r.status(), page.url(), errs);
  await page.screenshot({ path: `out/rc-${name}-${tag}.png`, fullPage: true });
  await page.close();
}
await browser.close();
