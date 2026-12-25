// Collects comparable facts per page from the rendered DOM. Writes out/facts.json.
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE, OUT } from "./lib/session.mjs";

const pages = JSON.parse(fs.readFileSync(path.join(OUT, "pages.json"), "utf8")).filter((p) => !p.route.startsWith("/login"));
const { browser } = await launch();
const ctx = await context(browser);
const facts = [];
for (const p of pages) {
  const page = await ctx.newPage();
  await page.goto(BASE + p.url).catch(() => {});
  await settle(page);
  await page.waitForTimeout(500);
  const f = await page.evaluate(() => {
    const txt = (e) => (e.innerText || e.textContent || "").trim().replace(/\s+/g, " ");
    const btn = (b) => ({ text: txt(b), variant: b.getAttribute("data-variant") || "primary", size: b.getAttribute("data-size") || "", tag: b.tagName.toLowerCase() });
    return {
      kicker: txt(document.querySelector(".modern-kicker") || document.body).slice(0, 40),
      title: txt(document.querySelector(".modern-mast h1") || document.body).slice(0, 60),
      mastActions: [...document.querySelectorAll(".modern-mast-actions .btn")].map(btn),
      th: [...document.querySelectorAll("main table.table thead th")].map((t) => ({ text: txt(t), align: getComputedStyle(t).textAlign })),
      emptyTexts: [...document.querySelectorAll("main p, main td, main .record-empty")].map(txt).filter((t) => /^(nenhum|nenhuma|-|—)\b|^-$/i.test(t)).slice(0, 6),
      dialogs: [...document.querySelectorAll("dialog")].map((d) => ({ id: d.id, title: txt(d.querySelector("h2") || d), buttons: [...d.querySelectorAll("footer .btn")].map(btn), labelledby: d.getAttribute("aria-labelledby") })),
      toolbar: [...document.querySelectorAll(".modern-toolbar .btn")].map(btn),
      sectionTitles: [...document.querySelectorAll("main .card > header h2, main .record-section h2")].map((h) => ({ text: txt(h), transform: getComputedStyle(h).textTransform, size: getComputedStyle(h).fontSize })).slice(0, 8),
      statusCells: [...document.querySelectorAll("main table.table tbody td")].filter((td) => /^(Ativo|Inativo|Pendente|Aprovado|Rejeitado|Rascunho|Pronto)$/.test(txt(td)) && !td.querySelector(".badge")).length,
      statusBadges: [...document.querySelectorAll("main table.table tbody td .badge")].length,
      primaryCount: [...document.querySelectorAll("main .btn:not([data-variant])")].filter((b) => b.offsetParent).length,
      smallTargets: [...document.querySelectorAll("main a, main button, main [role=menuitem], header a, header button")].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width > 0 && (r.width < 24 || r.height < 24); }).map((e) => `${e.tagName.toLowerCase()}:${txt(e).slice(0, 20) || e.getAttribute("aria-label") || e.className}:${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`).slice(0, 6),
      requiredWithoutMark: [...document.querySelectorAll("main [required]")].length,
      headings: [...document.querySelectorAll("main h1, main h2, main h3, main h4")].map((h) => h.tagName).join(""),
    };
  });
  facts.push({ route: p.route, url: p.url, ...f });
  await page.close();
  process.stdout.write(".");
}
await browser.close();
fs.writeFileSync(path.join(OUT, "facts.json"), JSON.stringify(facts, null, 2));
console.log("\n");
for (const f of facts) console.log(f.route.padEnd(42), "|", f.kicker.padEnd(22), "|", f.mastActions.map((b) => `${b.text}[${b.variant}${b.tag === "a" ? ",a" : ""}]`).join(" "), "| primary:", f.primaryCount);
