// Annotated screenshots for 06-ux-audit: outlines the problem elements with a numbered label.
import path from "node:path";
import { launch, context, settle, BASE, SCREENS, STATE } from "./lib/session.mjs";

const shots = [
  { id: "ux01", url: "/accounts-receivable/orders/3/edit", sel: ".row-trash", label: "Linhas colapsadas" },
  { id: "ux02", url: "/users", open: 'main button[onclick*="showModal"]', sel: "dialog[open] button[aria-label='Close dialog'], dialog[open] header", label: "Sem nome acessível / ícone sem alt" },
  { id: "ux03", url: "/users", width: "mobile", fresh: true, sel: "#left-sidebar [data-sidebar='sidebar']", label: "Menu cobre a página" },
  { id: "ux04", url: "/accounts-payable/create", width: "mobile", sel: ".ap-wizard-nav, #ap-entity-combobox, .ap-wizard-stage .combo", label: "Etapas ocupam a tela; campo cortado", scroll: 0 },
  { id: "ux05", url: "/users", open: 'main button[onclick*="showModal"]', sel: "dialog[open] input, dialog[open] select", label: "Borda 1.36:1" },
  { id: "ux06", url: "/accounts-payable/3", sel: ".modern-mast-actions .btn[data-variant=destructive], .modern-mast-lead .badge", label: "Cancelar = excluir? / status sem rótulo" },
  { id: "ux07", url: "/teams/1", sel: "main .btn:not([data-variant])", label: "4 ações primárias" },
  { id: "ux08", url: "/accounts-payable", sel: "main table.table tbody td:first-child a", label: "Alvo 7×18px" },
  { id: "ux09", url: "/accounts-payable/payments/create", sel: "main .alert", label: "Beco sem saída" },
  { id: "ux10", url: "/inventory", sel: ".modern-mast-actions", label: "4 botões no cabeçalho" },
  { id: "ux11", url: "/accounts-payable/3", sel: "main .record-fields", label: "21 campos em uma seção", full: true },
  { id: "ux12", url: "/dev/design-system#search", theme: "dark", sel: "#search .input-group img", label: "Ícone escuro no escuro" },
  { id: "ux13", url: "/accounting", sel: "main .btn", label: "Filtros sem busca" },
  { id: "ux14", url: "/accounts-payable/create", sel: "[data-ap-wizard-next]", click: "[data-ap-wizard-next]", label: "Validação nativa, um campo por vez" },
  { id: "ux15", url: "/dashboard", sel: "main h3.heading", label: "h3 32px > h1 28px", full: true },
  { id: "ux16", url: "/accounts-payable/3", sel: "main .record-section table", label: "Tabela cortada", scroll: 700 },
];

const { browser } = await launch();
for (const s of shots.filter((x) => !process.argv[2] || x.id === process.argv[2])) {
  const width = s.width || "desktop";
  const ctx = s.fresh ? await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: STATE }) : await context(browser, width, s.theme || "light");
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(BASE + s.url);
  await settle(page);
  if (s.open) {
    await page.click(s.open);
    await page.waitForTimeout(400);
  }
  if (s.click) {
    await page.click(s.click);
    await page.waitForTimeout(400);
  }
  const n = await page.evaluate(
    ([sel, label]) => {
      const els = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
      els.slice(0, 6).forEach((e, i) => {
        e.style.outline = "3px solid #e0115f";
        e.style.outlineOffset = "2px";
        if (i === 0) {
          const r = e.getBoundingClientRect();
          const tag = document.createElement("div");
          tag.textContent = label;
          Object.assign(tag.style, { position: "absolute", left: `${Math.max(4, r.left + window.scrollX)}px`, top: `${Math.max(4, r.top + window.scrollY - 26)}px`, background: "#e0115f", color: "#fff", font: "600 12px/1.6 sans-serif", padding: "1px 6px", zIndex: 2147483647, pointerEvents: "none", whiteSpace: "nowrap" });
          (e.closest("dialog[open]") || document.body).appendChild(tag);
          if (e.closest("dialog[open]")) Object.assign(tag.style, { position: "fixed", left: `${r.left}px`, top: `${Math.max(4, r.top - 26)}px` });
        }
      });
      if (els[0] && !els[0].closest("dialog[open]")) els[0].scrollIntoView({ block: "center" });
      return els.length;
    },
    [s.sel, s.label]
  );
  if (s.scroll) await page.evaluate((y) => window.scrollTo(0, y), s.scroll);
  await page.waitForTimeout(200);
  const file = `ux-${s.id}-${width}${s.theme === "dark" ? "-dark" : ""}.png`;
  await page.screenshot({ path: path.join(SCREENS, file), fullPage: !!s.full });
  console.log(file, "highlighted:", n);
  await ctx.close();
}
await browser.close();
