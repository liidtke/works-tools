import path from "node:path";
import { launch, context, settle, BASE, SCREENS, fileName } from "./lib/session.mjs";

const { browser, org } = await launch();
console.log("organization:", org);

for (const width of ["desktop", "mobile"]) {
  const ctx = await context(browser, width);
  const page = await ctx.newPage();
  for (const [route, name] of [["/", "home"], ["/users", "users"]]) {
    await page.goto(BASE + route);
    await settle(page);
    const file = path.join(SCREENS, fileName("smoke", name, "default", width));
    await page.screenshot({ path: file, fullPage: true });
    console.log("wrote", file);
  }
  await ctx.close();
}
await browser.close();
