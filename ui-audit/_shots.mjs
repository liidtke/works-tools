import { launch, context, settle, BASE } from "/home/aldo/Projects/works/.tools/ui-audit/lib/session.mjs";
const { browser, org } = await launch();
console.log("org", org);
const ctx = await context(browser, "desktop", "light");
const urls = JSON.parse(process.argv[2]);
for (const [name, url] of urls) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  const r = await page.goto(BASE + url);
  await settle(page);
  const cards = await page.evaluate(() => document.querySelectorAll("main .content-card, main .document-card, main .card-stack").length);
  console.log(name, r.status(), page.url(), "cards:", cards, errs);
  await page.screenshot({ path: `/tmp/shot-${name}.png`, fullPage: true });
  await page.close();
}
await browser.close();
