import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const ctx = await context(browser, "desktop", "light");
const page = await ctx.newPage();
const ext = []; page.on("request", (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
const bad = []; page.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
for (const u of ["/", "/users", "/dev/design-system"]) { await page.goto(BASE + u); await settle(page); }
console.log("external", ext, "bad", bad, "errs", errs);
console.log(await page.evaluate(() => ({ htmx: !!window.htmx, hs: !!window._hyperscript, font: getComputedStyle(document.body).fontFamily, loaded: [...document.fonts].filter(f => f.status === "loaded").map(f => f.family) })));
await browser.close();
