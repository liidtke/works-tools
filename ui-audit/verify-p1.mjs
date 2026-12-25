// Verifies roadmap P1 components on /dev/design-system.
import { launch, context, settle, BASE } from "./lib/session.mjs";

const { browser } = await launch();
const check = (id, name, ok, detail = "") => console.log(`${ok ? "PASS" : "FAIL"}  ${id}  ${name}${detail ? "  → " + detail : ""}`);

for (const [label, width] of [["desktop", "desktop"], ["mobile", "mobile"]]) {
  const ctx = await context(browser, width, "light");
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + "/dev/design-system");
  await settle(page);
  check("js", `${label}: no page errors`, errors.length === 0, errors.join("; "));

  // P1-1 table + cards
  const t = await page.evaluate(() => ({
    headers: [...document.querySelectorAll("#tables table th")].map((h) => h.textContent.trim() + (["right", "end"].includes(getComputedStyle(h).textAlign) ? "→" : "")),
    cards: document.querySelectorAll("#tables .list-cards .card").length,
    tableVisible: !!document.querySelector("#tables table")?.offsetParent,
    cardsVisible: !!document.querySelector("#tables .list-cards")?.offsetParent
  }));
  check("P1-1", `${label}: columns`, t.headers.join("|") === "Nome|Função|Saldo→|Situação|Ações→", t.headers.join("|"));
  check("P1-1", `${label}: table or cards by width`, label === "desktop" ? t.tableVisible : t.cardsVisible, JSON.stringify(t));

  // P1-2 actions order
  const order = await page.evaluate(() => [...document.querySelectorAll("#headers .modern-actions")].pop()?.innerText.replace(/\s+/g, " "));
  check("P1-2", `${label}: actions order`, /Mais ações.*Secundária.*Primária/.test(order || ""), order);

  // P1-3 badges
  const badges = await page.evaluate(() => document.querySelectorAll("#badges .badge").length);
  check("P1-3", `${label}: badges rendered`, badges >= 20, String(badges));

  // P1-5 fields
  const fields = await page.evaluate(() => {
    const g = document.querySelector("#details .section-fields");
    return { cols: getComputedStyle(g).gridTemplateColumns.split(" ").length, dash: g.innerText.includes("—"), money: getComputedStyle(g.querySelector(".section-field-money .record-field-value")).textAlign };
  });
  check("P1-5", `${label}: fields grid`, fields.dash && (label === "desktop" ? fields.cols === 3 : fields.cols === 1), JSON.stringify(fields));

  // P1-6/10 wizard
  await page.locator("#wizard").scrollIntoViewIfNeeded();
  const compactVisible = await page.evaluate(() => !!document.querySelector("#wizard .wizard-compact")?.offsetParent);
  check("P1-6", `${label}: compact header visibility`, label === "mobile" ? compactVisible : !compactVisible);
  await page.click("#wizard [data-wizard-next]");
  const err = await page.evaluate(() => ({
    msg: document.getElementById("ds-wiz-1-error")?.textContent,
    invalid: document.getElementById("ds-wiz-1").getAttribute("aria-invalid"),
    described: document.getElementById("ds-wiz-1").getAttribute("aria-describedby"),
    step: document.querySelector("[data-wizard]").dataset.current
  }));
  check("P1-10", `${label}: required message under field`, err.msg === "Preencha este campo" && err.invalid === "true" && err.step === "1", JSON.stringify(err));
  await page.fill("#ds-wiz-1", "x");
  const cleared = await page.evaluate(() => !document.getElementById("ds-wiz-1-error"));
  check("P1-10", `${label}: error clears on input`, cleared);
  await page.click("#wizard [data-wizard-next]");
  await page.click("#wizard [data-wizard-next]");
  const last = await page.evaluate(() => ({ step: document.querySelector("[data-wizard]").dataset.current, save: !document.querySelector("[data-wizard-save]").hidden, next: document.querySelector("[data-wizard-next]").hidden, compact: document.querySelector("[data-wizard-compact]").textContent }));
  check("P1-6", `${label}: reaches last step`, last.step === "3" && last.save && last.next, JSON.stringify(last));

  // P1-7 openButton
  await page.evaluate(() => document.querySelector('#buttons button').scrollIntoView());
  await page.getByText("ActionModal.openButton").first().click();
  const open = await page.evaluate(() => document.getElementById("ds-dialog-view").open);
  check("P1-7", `${label}: openButton opens dialog`, open);

  await page.screenshot({ path: `out/p1-${label}.png`, fullPage: false });
  await ctx.close();
}
await browser.close();
