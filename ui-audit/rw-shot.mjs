import { launch, context, settle, BASE } from "./lib/session.mjs";
import fs from "node:fs";
// usage: node rw-shot.mjs <name> <width> <theme> <url|file> [fullPage]
const [name, w = "desktop", theme = "light", target, full = "1"] = process.argv.slice(2);
const { browser } = await launch();
const ctx = await context(browser, w, theme);
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", m => m.type()==="error" && errs.push(m.text()));
await page.goto(target.startsWith("/") && !target.startsWith("//") && !fs.existsSync(target) ? BASE + target : "file://" + target);
await settle(page);
await page.screenshot({ path: `out/rw/${name}.png`, fullPage: full === "1" });
console.log("errors:", errs.slice(0,5));
await browser.close();
