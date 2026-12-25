// Measures multi-section pages: container, gaps, touching borders, padding, titles, sticky footer overlap.
// Writes out/sections.json and annotated ux-sections-*.png.
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE, OUT, SCREENS } from "./lib/session.mjs";

const pages = JSON.parse(fs.readFileSync(path.join(OUT, "pages.json"), "utf8")).filter((p) => !p.route.startsWith("/login") && !p.route.startsWith("/dev/"));
const { browser } = await launch();
const results = [];

const measure = () => {
  const px = (v) => Math.round(parseFloat(v) * 10) / 10;
  let blocks = [...document.querySelectorAll("main .record-section")];
  let kind = "record-section";
  if (blocks.length < 2) {
    blocks = [...document.querySelectorAll("main .card")].filter((c) => !c.closest(".list-cards, .request-catalog, .modern-launch, dialog") && !c.parentElement.closest(".card"));
    kind = "card";
  }
  blocks = blocks.filter((b) => b.getClientRects().length && b.getBoundingClientRect().height > 0);
  if (blocks.length < 2) return null;
  const boxOf = (b) => (b.classList.contains("record-section") ? b.querySelector(":scope > .card") || b : b);
  const boxes = blocks.map(boxOf);
  const containers = [...new Set(blocks.map((b) => {
    const p = b.parentElement;
    return `${p.tagName.toLowerCase()}.${[...p.classList].join(".") || "(none)"}`;
  }))];
  const pairs = [];
  for (let i = 0; i < boxes.length - 1; i++) {
    const a = boxes[i].getBoundingClientRect();
    const b = boxes[i + 1].getBoundingClientRect();
    // only vertical neighbors (b below a, overlapping horizontally)
    if (b.top < a.bottom - 2 || b.left >= a.right || b.right <= a.left) continue;
    const ca = getComputedStyle(boxes[i]);
    const cb = getComputedStyle(boxes[i + 1]);
    const gap = px(b.top - a.bottom);
    const joined = gap <= 0.5 ? px(parseFloat(ca.borderBottomWidth) + parseFloat(cb.borderTopWidth)) : 0;
    pairs.push({ i, gap, joinedBorderPx: joined });
  }
  const cs = getComputedStyle(boxes[0]);
  const body = boxes[0].querySelector(":scope > section") || boxes[0];
  const titles = boxes.map((b) => b.querySelector(":scope > header h2, :scope > header h3")).filter(Boolean).map((h) => {
    const c = getComputedStyle(h);
    return `${c.textTransform === "uppercase" ? "upper" : "sentence"} ${px(c.fontSize)}px/${c.fontWeight}`;
  });
  // sticky footer overlap at bottom of page
  window.scrollTo(0, document.body.scrollHeight);
  const footer = [...document.querySelectorAll("main .record-footer, main [class*=footer]")].find((f) => getComputedStyle(f).position === "sticky");
  let overlap = null;
  if (footer) {
    const fr = footer.getBoundingClientRect();
    const hit = boxes.map((b, i) => ({ i, r: b.getBoundingClientRect() })).filter(({ r }) => r.bottom > fr.top + 1 && r.top < fr.bottom - 1 && !footer.closest(".card"));
    overlap = { footer: footer.className, coversSections: hit.map((h) => h.i), px: hit.length ? Math.round(Math.max(...hit.map((h) => Math.min(h.r.bottom, fr.bottom) - fr.top))) : 0 };
  }
  window.scrollTo(0, 0);
  return {
    kind,
    count: blocks.length,
    containers,
    gaps: [...new Set(pairs.map((p) => p.gap))],
    touching: pairs.filter((p) => p.joinedBorderPx > 0).length,
    joinedBorderPx: [...new Set(pairs.filter((p) => p.joinedBorderPx).map((p) => p.joinedBorderPx))],
    border: `${px(cs.borderTopWidth)}px ${cs.borderTopColor}`,
    padding: `${getComputedStyle(body).paddingTop} ${getComputedStyle(body).paddingLeft}`,
    cardPadding: `${cs.paddingTop} ${cs.paddingLeft}`,
    titles: [...new Set(titles)],
    footer: overlap,
  };
};

for (const width of ["desktop", "mobile"]) {
  const ctx = await context(browser, width);
  for (const p of pages) {
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(BASE + p.url).catch(() => {});
    await settle(page);
    const m = await page.evaluate(measure).catch(() => null);
    if (m) results.push({ route: p.route, url: p.url, width, ...m });
    await page.close();
  }
  await ctx.close();
}

// Annotated evidence.
const shots = [
  { file: "ux-sections-touching-desktop.png", url: "/request-categories/create", mode: "touch" },
  { file: "ux-sections-gap-desktop.png", url: "/order-categories/create", mode: "gap" },
  { file: "ux-sections-footer-desktop.png", url: "/request-categories/create", mode: "footer" },
  { file: "ux-sections-footer-order-desktop.png", url: "/order-categories/create", mode: "footer" },
];
const ctx = await context(browser, "desktop");
for (const s of shots) {
  const page = await ctx.newPage();
  await page.goto(BASE + s.url);
  await settle(page);
  await page.evaluate((mode) => {
    const tag = (r, text) => {
      const t = document.createElement("div");
      t.textContent = text;
      Object.assign(t.style, { position: "absolute", left: `${r.left + window.scrollX + 8}px`, top: `${r.top + window.scrollY - 13}px`, background: "#e0115f", color: "#fff", font: "600 12px/1.6 sans-serif", padding: "1px 6px", zIndex: 99999 });
      document.body.appendChild(t);
    };
    const mark = (r, label) => {
      const d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: `${r.left + window.scrollX - 3}px`, top: `${r.top + window.scrollY - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px`, outline: "3px solid #e0115f", zIndex: 99998, pointerEvents: "none" });
      document.body.appendChild(d);
      tag(r, label);
    };
    const cards = [...document.querySelectorAll("main .record-section > .card")].filter((c) => c.getClientRects().length);
    if (mode === "touch" || mode === "gap") {
      for (let i = 0; i < cards.length - 1; i++) {
        const a = cards[i].getBoundingClientRect();
        const b = cards[i + 1].getBoundingClientRect();
        const g = b.top - a.bottom;
        const r = { left: a.left + a.width * 0.35, top: a.bottom - 4, width: a.width * 0.3, height: Math.max(g, 0) + 8 };
        mark(r, mode === "touch" ? (g <= 0.5 ? "2px: borda + borda" : `${Math.round(g)}px`) : `${Math.round(g)}px`);
      }
    } else {
      window.scrollTo(0, 0);
      const f = [...document.querySelectorAll("main .record-footer")].find((x) => getComputedStyle(x).position === "sticky");
      if (f) mark(f.getBoundingClientRect(), "Rodapé fixo sobre a seção");
    }
  }, s.mode);
  await page.screenshot({ path: path.join(SCREENS, s.file), fullPage: s.mode !== "footer" });
  await page.close();
}
await ctx.close();
await browser.close();

fs.writeFileSync(path.join(OUT, "sections.json"), JSON.stringify(results, null, 2));
const short = (c) => c.replace(/^div\./, "");
console.log("route".padEnd(42), "w", "n", "container".padEnd(26), "gaps".padEnd(12), "touch", "titles".padEnd(34), "footer");
for (const r of results)
  console.log(r.route.padEnd(42), r.width[0], String(r.count).padEnd(2), r.containers.map(short).join(",").slice(0, 26).padEnd(26), JSON.stringify(r.gaps).slice(0, 12).padEnd(12), String(r.touching ? `${r.touching}×${r.joinedBorderPx}px` : "-").padEnd(5), r.titles.join(",").slice(0, 34).padEnd(34), r.footer ? `covers ${r.footer.px}px [${r.footer.coversSections}]` : "-");
