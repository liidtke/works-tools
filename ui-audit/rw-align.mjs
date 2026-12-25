import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
for (const w of [1440, 1920, 1100]) {
  await page.setViewportSize({ width: w, height: 800 });
  for (const u of ["/users", "/service-requests/1", "/"]) {
    await page.goto(BASE + u); await settle(page); await page.waitForTimeout(600);
    console.log(w, u, await page.evaluate(() => { const L = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().left) : null; }; const R = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().right) : null; }; return `brandL=${L(".masthead-brand")} heroL=${L(".page-hero h1")||L(".page-hero .breadcrumb")} acctR=${R(".masthead-actions")} heroActR=${R(".page-hero__actions")}`; }));
  }
}
await page.screenshot({ path: "out/rw/align.png", clip: { x: 0, y: 0, width: 600, height: 300 } });
await browser.close();
