// Static analysis of F# views and CSS. Writes out/tally.json.
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const walk = (dir, ext) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ["bin", "obj", "Generated", "node_modules"].includes(e.name) ? [] : walk(p, ext);
    return p.endsWith(ext) ? [p] : [];
  });

const UI = ["Works.UI", "Works.UI.Components", "Works.Accounting/UI"];
const EXCLUDE = (f) => f.endsWith("DesignSystem.fs");
const files = UI.flatMap((d) => walk(path.join(REPO, d), ".fs")).filter((f) => !EXCLUDE(f)).map((f) => ({ file: path.relative(REPO, f), text: fs.readFileSync(f, "utf8") }));

/** Every match of re as {file, line, text}. */
function hits(re, scope = files) {
  const out = [];
  for (const { file, text } of scope)
    text.split("\n").forEach((l, i) => {
      if (re.test(l)) out.push({ file, line: i + 1, text: l.trim().slice(0, 160) });
      re.lastIndex = 0;
    });
  return out;
}
const byFile = (list) => Object.entries(list.reduce((a, h) => ((a[h.file] = (a[h.file] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
const count = (re) => hits(re).length;
const notComponents = files.filter((f) => !f.file.startsWith("Works.UI.Components"));

const variantRe = /(?:data|attr)\s*\(\s*"(?:data-)?variant"\s*,\s*"([^"]+)"/g;
const variants = {};
for (const { text } of files) for (const m of text.matchAll(variantRe)) variants[m[1]] = (variants[m[1]] || 0) + 1;

// Tailwind-like utilities used in class' strings, per project.
const classStrings = (scope) =>
  scope.flatMap(({ file, text }) => [...text.matchAll(/class'\s*=\s*\$?"([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean).map((c) => ({ c, file }))));
const utilRe = /^(?:[a-z]+:)*-?(?:m[trblxyse]?|p[trblxyse]?|gap(?:-[xy])?|space-[xy]|w|h|min-w|max-w|min-h|max-h|grid-cols|col-span|text|font|leading|tracking|rounded(?:-[trbl]{1,2})?|border(?:-[trblxy])?|flex|items|justify|self|place|grid|inline|block|hidden|shrink|grow|order|overflow|truncate|whitespace|z|top|left|right|bottom|inset|opacity|shadow|bg|tabular)(?:-[a-z0-9.\[\]/%#:_-]+)?$/;
const css = (n) => fs.readFileSync(path.join(REPO, "Works/wwwroot", n), "utf8");
const uno = css("uno.css");
const esc = (c) => c.replace(/([:.\[\]/%#])/g, "\\$1");
const generated = (c) => uno.includes("." + esc(c) + "{") || uno.includes("." + esc(c) + ",") || uno.includes("." + esc(c) + ":") || uno.includes("." + esc(c) + " ");
const allCustomCss = ["styles.css", "modern.css", "sidebar.css", "theme.css", "installments.css", "attachments.css", "login.css"].map((n) => css(n)).join("\n");
const definedInCustom = (c) => new RegExp("\\." + esc(c).replace(/\\/g, "\\\\") + "(?![\\w-])").test(allCustomCss);

const used = classStrings(files).filter((x) => utilRe.test(x.c));
const outsideUi = used.filter((x) => !x.file.startsWith("Works.UI/"));
const missing = {};
for (const x of outsideUi)
  if (!used.some((u) => u.c === x.c && u.file.startsWith("Works.UI/")) && !generated(x.c) && !definedInCustom(x.c)) (missing[x.c] ||= new Set()).add(x.file);

const spacing = {};
for (const x of used) {
  const m = x.c.match(/^(?:[a-z]+:)*(m[trblxyse]?|p[trblxyse]?|gap(?:-[xy])?|space-[xy])-(\d+(?:\.\d+)?|px|auto)$/);
  if (m) (spacing[m[1]] ||= {})[m[2]] = (spacing[m[1]][m[2]] || 0) + 1;
}
const radius = {};
for (const x of used) if (/^rounded/.test(x.c) || /^border(-|$)/.test(x.c)) radius[x.c] = (radius[x.c] || 0) + 1;
const cardClasses = {};
for (const { text } of files) for (const m of text.matchAll(/class'\s*=\s*"((?:[^"]*\s)?card(?:\s[^"]*)?)"/g)) cardClasses[m[1]] = (cardClasses[m[1]] || 0) + 1;
const badgeClasses = {};
for (const { text } of files) for (const m of text.matchAll(/class'\s*=\s*"((?:[^"]*\s)?badge(?:[\s-][^"]*)?)"/g)) badgeClasses[m[1]] = (badgeClasses[m[1]] || 0) + 1;

// CSS tokens and collisions.
const tokens = (text) => [...new Set([...text.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]))];
const collisions = [...allCustomCss.matchAll(/^\s*\.((?:grid|gap-\d|cols-\d|flex|hidden|container|text-[a-z]+|border|rounded))\s*[{,]/gm)].map((m) => m[1]);
const cssLines = (n) => css(n).split("\n").length;
const radii = {};
for (const m of allCustomCss.matchAll(/border-radius\s*:\s*([^;]+);/g)) radii[m[1].trim()] = (radii[m[1].trim()] || 0) + 1;
const borders = {};
for (const m of allCustomCss.matchAll(/(?<![-\w])border(?:-(?:top|bottom|left|right))?\s*:\s*([^;]+);/g)) borders[m[1].trim()] = (borders[m[1].trim()] || 0) + 1;
const paddings = {};
for (const m of allCustomCss.matchAll(/(?<![-\w])padding\s*:\s*([^;]+);/g)) paddings[m[1].trim()] = (paddings[m[1].trim()] || 0) + 1;
const gaps = {};
for (const m of allCustomCss.matchAll(/(?<![-\w])gap\s*:\s*([^;]+);/g)) gaps[m[1].trim()] = (gaps[m[1].trim()] || 0) + 1;
const fontSizes = {};
for (const m of allCustomCss.matchAll(/font-size\s*:\s*([^;]+);/g)) fontSizes[m[1].trim()] = (fontSizes[m[1].trim()] || 0) + 1;
const hexes = {};
for (const m of allCustomCss.matchAll(/#[0-9a-f]{3,8}\b/gi)) hexes[m[0].toLowerCase()] = (hexes[m[0].toLowerCase()] || 0) + 1;
const sort = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]));

const usage = (name) => byFile(hits(new RegExp(name.replace(/\./g, "\\.") + "\\b"), notComponents));

const tally = {
  files: files.length,
  // Classes built dynamically in components (not visible to the Tailwind scanner as literals).
  dynamicClasses: Object.fromEntries(
    ["sm:max-w-sm", "sm:max-w-md", "sm:max-w-lg", "ap-dialog-wide", "w-[180px]", "min-w-32"].map((c) => [c, { inUnoCss: generated(c), inCustomCss: definedInCustom(c) }])
  ),
  buttons: {
    rawBtn: count(/class'\s*=\s*\$?"btn[\s"]/),
    rawBtnByFile: byFile(hits(/class'\s*=\s*\$?"btn[\s"]/)).slice(0, 15),
    variants: sort(variants),
    syntax: {
      dataNoSpace: count(/\.data\("variant"/),
      dataSpace: count(/\.data \("variant"/),
      attrDataVariant: count(/\.attr\s*\("data-variant"/),
    },
    extraClasses: sort(Object.fromEntries(Object.entries(classStrings(files).reduce((a, x) => a, {})))),
    btnWithExtra: sort(files.flatMap(({ text }) => [...text.matchAll(/class'\s*=\s*"(btn [^"]+)"/g)].map((m) => m[1])).reduce((a, c) => ((a[c] = (a[c] || 0) + 1), a), {})),
    helperHxGet: usage("Button.hxGet"),
  },
  tables: { raw: count(/table\s*\(\s*class'\s*=\s*"[^"]*table/), rawByFile: byFile(hits(/table\s*\(\s*class'\s*=\s*"[^"]*table/)), loadMoreWithTable: usage("LoadMore.withTable").length },
  dialogs: {
    actionModal: byFile(hits(/ActionModal\.(modal|dialog|dialogWithActions|dialogView)\b/, notComponents)).length,
    handBuilt: hits(/(?:Tags\.)?dialog\s*\(\s*id\s*=|let private dialog \(|let dialog \(/, files.filter((f) => !f.file.endsWith("ActionModal.fs"))),
    inlineShowModal: hits(/showModal\(\)/, notComponents).length,
    hardcodedAria: hits(/aria-(labelledby|describedby)", "edit/),
  },
  selects: {
    rawSelect: hits(/\bselect\s*\(.*class'\s*=\s*"select/),
    combobox: byFile(hits(/Combobox\.(fromItems|fromGet|combobox|fromItemsRequired|fromGetRequired)\b/, notComponents)),
    selectsModule: hits(/Selects\.selectInput|selectInput\s/, notComponents),
  },
  headers: {
    masthead: byFile(hits(/PageChrome\.(masthead|mastheadWithStatus)\b|\bmasthead(WithStatus)?\s/, notComponents)),
    pageTitle: hits(/Headers\.pageTitle|pageTitle\s/, notComponents),
    handHeadings: hits(/h[1-4]\s*\(\s*class'\s*=\s*"heading/, notComponents),
    modernWrapper: usage("PageChrome.modern").length,
    sectionContainer: hits(/section_container/, notComponents),
  },
  wizards: hits(/ap-wizard-panel/),
  wizardPrefixes: [...new Set(files.flatMap(({ text }) => [...text.matchAll(/data-(\w+)-wizard-next/g)].map((m) => m[1])))],
  details: { detailsGrid: byFile(hits(/details-grid/)), recordSection: byFile(hits(/record-section/)), recordSteps: byFile(hits(/record-steps/)) },
  emptyStates: hits(/Nenhum[a]? [^"]*encontrad|record-empty|Nenhuma etapa|\{ "-" \}|"Nenhum Item/i, notComponents),
  feedback: { toasts: byFile(hits(/Toasts\.(success|warn|error|failureToast)/, notComponents)).length, alerts: byFile(hits(/Alerts\.(success|alert|failureAlert)/, notComponents)).length, toastSuccessCalls: hits(/Toasts\.success/, notComponents).length },
  icons: { imgIcons: count(/img\s*\(.*\/static\/icons\//), inlineSvg: count(/<svg/), inlineSvgByFile: byFile(hits(/<svg/)) },
  cards: sort(cardClasses),
  badges: sort(badgeClasses),
  utilities: { distinct: new Set(used.map((x) => x.c)).size, spacing, borderRadiusUtilities: sort(radius) },
  tailwindMissing: Object.fromEntries(Object.entries(missing).map(([c, f]) => [c, [...f]])),
  css: {
    lines: Object.fromEntries(["styles.css", "modern.css", "sidebar.css", "theme.css", "installments.css", "attachments.css", "login.css"].map((n) => [n, cssLines(n)])),
    tokensRoot: tokens(css("styles.css").split(/\n\}/)[0]),
    tokensAll: tokens(allCustomCss),
    collisions,
    borderRadius: sort(radii),
    borders: sort(borders),
    paddings: sort(paddings),
    gaps: sort(gaps),
    fontSizes: sort(fontSizes),
    hexColors: Object.keys(hexes).length,
    importantCount: (allCustomCss.match(/!important/g) || []).length,
  },
  accounting: {
    masthead: byFile(hits(/masthead/, files.filter((f) => f.file.startsWith("Works.Accounting")))),
    privateDialogs: hits(/let private dialog|dialog\s*\(id/, files.filter((f) => f.file.startsWith("Works.Accounting"))),
    rawFlex: count(/class'\s*=\s*"flex/),
  },
};
delete tally.buttons.extraClasses;

fs.writeFileSync(path.join(OUT, "tally.json"), JSON.stringify(tally, null, 2));
console.log("raw btn:", tally.buttons.rawBtn, "variants:", JSON.stringify(tally.buttons.variants), "syntax:", JSON.stringify(tally.buttons.syntax));
console.log("tables raw:", tally.tables.raw, "dialogs hand-built:", tally.dialogs.handBuilt.length, "inline showModal:", tally.dialogs.inlineShowModal);
console.log("selects raw:", tally.selects.rawSelect.length, "combobox files:", tally.selects.combobox.length, "Selects module:", tally.selects.selectsModule.length);
console.log("wizards:", tally.wizards.length, tally.wizardPrefixes, "empty states:", tally.emptyStates.length);
console.log("icons img:", tally.icons.imgIcons, "inline svg:", tally.icons.inlineSvg);
console.log("tailwind missing:", Object.keys(tally.tailwindMissing).length, Object.keys(tally.tailwindMissing).slice(0, 30).join(" "));
console.log("collisions:", tally.css.collisions.join(" "));
console.log("radius values:", JSON.stringify(tally.css.borderRadius));
