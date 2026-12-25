import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const pages = [["/departments","#departments-list"],["/organizations","#organizations-list"],["/companies","#entities-list"],["/bank-accounts","#bank-accounts-list"],["/pix-accounts","#pix-accounts-list"]];
for (const w of ["desktop","mobile"]) {
  const ctx = await context(browser, w, "light");
  for (const [url, list] of pages) {
    const page = await ctx.newPage();
    const errs = []; page.on("pageerror", (e) => errs.push(e.message));
    const r = await page.goto(BASE + url); await settle(page);
    const info = await page.evaluate((l) => ({ th: [...document.querySelectorAll(l + " th")].map(t => t.textContent).join("|"), rows: document.querySelectorAll(l + " tbody tr").length, cards: document.querySelectorAll(l + " .list-cards .card").length, empty: document.querySelector(l + " .empty-state")?.textContent, alert: document.querySelector(l + " .alert")?.textContent.slice(0,60) }), list);
    console.log(w, url, r.status(), JSON.stringify(info), errs.join(";"));
    if (w === "desktop" && url === "/pix-accounts") await page.screenshot({ path: "out/p2-pix.png" });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
