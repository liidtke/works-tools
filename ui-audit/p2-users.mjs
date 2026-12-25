import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
for (const w of ["desktop", "mobile"]) {
  const ctx = await context(browser, w, "light");
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(BASE + "/users"); await settle(page);
  console.log(w, await page.evaluate(() => ({ th: [...document.querySelectorAll("#users-list th")].map(t => t.textContent), rows: document.querySelectorAll("#users-list tbody tr").length, cards: document.querySelectorAll("#users-list .list-cards .card").length, badges: document.querySelectorAll("#users-list .badge").length, empty: !!document.querySelector(".empty-state") })), errs);
  await page.screenshot({ path: `out/p2-users-${w}.png` });
  if (w === "desktop") {
    await page.click("text=Adicionar usuário >> nth=0"); await page.waitForTimeout(300);
    await page.click("#add-dialog-submit"); await page.waitForTimeout(300);
    console.log(await page.evaluate(() => [...document.querySelectorAll("#add-dialog .field-error")].map(e => e.textContent)), await page.evaluate(() => document.activeElement.id));
    await page.screenshot({ path: "out/p2-users-dialog.png" });
  }
  await ctx.close();
}
await browser.close();
