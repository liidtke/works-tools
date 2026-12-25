import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
for (const theme of ["light", "dark"]) {
  const ctx = await context(browser, "desktop", theme);
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  for (const u of ["/users", "/dev/design-system", "/"]) {
    await page.goto(BASE + u); await settle(page);
    const r = await page.evaluate(() => ({ svg: document.querySelectorAll("svg.icon").length, img: document.querySelectorAll("img.icon").length, hidden: [...document.querySelectorAll("svg.icon")].every(s => s.getAttribute("aria-hidden") === "true"), colors: [...new Set([...document.querySelectorAll("svg.icon")].map(s => getComputedStyle(s).color))].slice(0,3), size: [...new Set([...document.querySelectorAll("svg.icon")].map(s => Math.round(s.getBoundingClientRect().width)))] }));
    console.log(theme, u, JSON.stringify(r), errs.join(";"));
  }
  await page.goto(BASE + "/users"); await settle(page);
  await page.screenshot({ path: `out/icons-${theme}.png`, clip: { x: 0, y: 0, width: 1440, height: 420 } });
  await ctx.close();
}
await browser.close();
