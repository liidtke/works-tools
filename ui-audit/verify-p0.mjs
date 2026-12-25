// Verifies roadmap P0 fixes against the running app. Prints PASS/FAIL per check.
import { launch, context, settle, BASE } from "./lib/session.mjs";

const { browser } = await launch();
const results = [];
const check = (id, name, ok, detail = "") => {
  results.push({ id, name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${id}  ${name}${detail ? "  → " + detail : ""}`);
};
const open = async (theme, width, url) => {
  const ctx = await context(browser, width, theme);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(BASE + url);
  await settle(page);
  return { ctx, page };
};

// ---- Desktop light
{
  const { ctx, page } = await open("light", "desktop", "/dev/design-system");

  // P0-1: toast shows the message that was passed
  await page.locator("#feedback").scrollIntoViewIfNeeded();
  await page.click('button[hx-get$="/toast/success"]');
  await page.waitForTimeout(700);
  const toast = await page.evaluate(() => document.getElementById("toaster").innerText.replace(/\s+/g, " ").trim());
  check("P0-1", "Toasts.success shows its message", toast.includes("Usuário criado"), toast);

  // P0-2: dialog sizes
  const widths = {};
  for (const size of ["Small", "Medium", "Large", "Wide"]) {
    const id = `ds-dialog-${size}`;
    await page.evaluate((i) => document.getElementById(i).showModal(), id);
    await page.waitForTimeout(150);
    widths[size] = await page.evaluate((i) => Math.round(document.querySelector(`#${i} > div`).getBoundingClientRect().width), id);
    if (size === "Medium") {
      // P0-3 while a dialog with a subtitle is open
      const a = await page.evaluate((i) => {
        const d = document.getElementById(i);
        const lb = d.getAttribute("aria-labelledby");
        const db = d.getAttribute("aria-describedby");
        const close = d.querySelector("button[aria-label]");
        return {
          lb, db,
          name: document.getElementById(lb)?.textContent,
          desc: document.getElementById(db)?.textContent,
          closeLabel: close?.getAttribute("aria-label"),
          closeImgAlt: close?.querySelector("img")?.getAttribute("alt") ?? (close?.querySelector("svg")?.getAttribute("aria-hidden") === "true" ? "" : null),
        };
      }, id);
      check("P0-3", "dialog is named by its own title", a.lb === `${id}-title` && a.name === "Dialog Medium", JSON.stringify(a));
      check("P0-3", "dialog description id exists", a.db === `${id}-desc` && !!a.desc);
      check("P0-3", "close button 'Fechar' with empty alt", a.closeLabel === "Fechar" && a.closeImgAlt === "");
    }
    await page.evaluate((i) => document.getElementById(i).close(), id);
  }
  check("P0-2", "Medium dialog wider than Small", widths.Medium > widths.Small && widths.Small <= 384 + 1, JSON.stringify(widths));
  const dialogIds = await page.evaluate(() => [...document.querySelectorAll("dialog")].map((d) => d.id + ":" + d.getAttribute("aria-labelledby")));
  check("P0-3", "no dialog points at id 'edit'", !dialogIds.some((x) => x.endsWith(":edit")), dialogIds.join(" "));
  const spin = await page.evaluate(() => {
    const e = document.querySelector("svg.animate-spin");
    return e ? getComputedStyle(e).animationName : "no spinner on page";
  });
  check("P0-2", "spinner class generated (animate-spin)", spin === "spin" || spin === "no spinner on page", spin);

  // P0-6 / P0-7
  const lang = await page.evaluate(() => document.documentElement.lang);
  check("P0-6", "html lang=pt-BR", lang === "pt-BR", lang);
  const brand = await page.evaluate(() => {
    const b = document.querySelector(".brand");
    return { tag: b.tagName, href: b.getAttribute("href"), label: b.getAttribute("aria-label"), text: b.textContent.trim() };
  });
  check("P0-7", "brand is a link to / named by its text", brand.tag === "A" && brand.href === "/" && !brand.label && brand.text === "DIA30", JSON.stringify(brand));
  const menu = await page.evaluate(() => {
    const t = document.querySelector("#dropdown-icons-trigger")?.textContent.trim();
    const items = [...document.querySelectorAll("#dropdown-icons-menu [role=menuitem]")].map((e) => e.textContent.trim());
    return { t, items };
  });
  check("P0-6", "user menu says 'Conta', no dead 'Ajustes'", menu.t === "Conta" && !menu.items.includes("Ajustes"), JSON.stringify(menu));
  const skip = await page.evaluate(() => {
    const a = document.querySelector(".skip-link");
    return { href: a?.getAttribute("href"), target: !!document.querySelector(a?.getAttribute("href")) };
  });
  check("P0-6", "skip link targets main", skip.href === "#main-content" && skip.target, JSON.stringify(skip));

  // P0-5
  const sel = await page.evaluate(() => !!document.querySelector("#select-trigger, [id$=-wrapper].select"));
  check("P0-5", "selectInput demo gone from showcase", !sel);
  await ctx.close();
}

// P0-6 English strings
{
  const { ctx, page } = await open("light", "desktop", "/users");
  const th = await page.evaluate(() => [...document.querySelectorAll("main table th")].map((t) => t.textContent.trim()));
  check("P0-6", "users table header 'Ações'", th.includes("Ações") && !th.includes("Actions"), th.join("|"));
  await ctx.close();
}

// P0-4 control borders (light + dark), focus ring intact
for (const theme of ["light", "dark"]) {
  const { ctx, page } = await open(theme, "desktop", "/users");
  await page.click('main button[onclick*="showModal"]');
  await page.waitForTimeout(400);
  const lum = (rgb) => {
    const c = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const info = await page.evaluate(() => {
    const dlg = document.querySelector("dialog[open]");
    const el = dlg.querySelector("input#email, input[name=email]");
    const sel = dlg.querySelector("select");
    el.blur();
    sel.blur();
    const g = (e) => ({ border: getComputedStyle(e).borderTopColor, bg: getComputedStyle(e).backgroundColor, width: getComputedStyle(e).borderTopWidth });
    return { input: g(el), select: g(sel), card: getComputedStyle(dlg.querySelector(":scope > div")).backgroundColor };
  });
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
  };
  const bg = info.card; // control backgrounds are transparent or input-bg; measure against the dialog surface
  const ri = ratio(info.input.border, bg);
  const rs = ratio(info.select.border, bg);
  check("P0-4", `${theme}: input border ≥ 3:1 on dialog surface`, ri >= 3, `${ri}:1 (${info.input.border})`);
  check("P0-4", `${theme}: select border ≥ 3:1 on dialog surface`, rs >= 3, `${rs}:1 (${info.select.border})`);
  // focus keeps its own color
  await page.focus("dialog[open] input[name=name]");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const focus = await page.evaluate(() => {
    const e = document.activeElement;
    return { name: e.name, border: getComputedStyle(e).borderTopColor, focusVisible: e.matches(":focus-visible") };
  });
  check("P0-4", `${theme}: focused input border differs from resting`, focus.focusVisible && focus.border !== info.input.border, JSON.stringify(focus));
  await ctx.close();
}

// P0-4 / P0-6 labels on the pages axe flagged
{
  const { ctx, page } = await open("light", "desktop", "/accounts-payable/installments");
  const n = await page.evaluate(() => [...document.querySelectorAll('input[name=installmentIds]')].filter((i) => !i.getAttribute("aria-label")).length);
  const total = await page.evaluate(() => document.querySelectorAll('input[name=installmentIds]').length);
  check("P0-4", "installment checkboxes have aria-label", n === 0, `${total} checkboxes, ${n} unlabeled`);
  await ctx.close();
}
{
  const { ctx, page } = await open("light", "desktop", "/fiscal/totalizers");
  const ok = await page.evaluate(() => { const i = document.querySelector('input[name=dueDate]'); return !i || (i.id && document.querySelector(`label[for="${i.id}"]`)); });
  check("P0-4", "totalizers date has a label", !!ok);
  await ctx.close();
}
{
  const { ctx, page } = await open("light", "desktop", "/document-categories");
  await page.click('main button[onclick*="showModal"]');
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const s = document.querySelector('dialog[open] select[name=fiscalDocumentType]');
    const labelled = s && s.id && !!document.querySelector(`label[for="${s.id}"]`);
    const a = document.querySelector('dialog[open] select[name=approvalTypes]');
    return { fiscal: labelled, approval: a ? a.getAttribute("aria-label") : "(not in add dialog)" };
  });
  check("P0-4", "document category selects named", r.fiscal && (r.approval === "Tipo de aprovação" || r.approval === "(not in add dialog)"), JSON.stringify(r));
  await ctx.close();
}
{
  const { ctx, page } = await open("light", "desktop", "/accounting/entries/new");
  const r = await page.evaluate(() => { const i = document.querySelector('input[name$=".description"]'); return i && i.id && !!document.querySelector(`label[for="${i.id}"]`); });
  check("P0-4", "accounting entry line description labelled", !!r);
  await ctx.close();
}

// P0-4 debit/credit in dark mode
{
  const { ctx, page } = await open("dark", "desktop", "/accounting/entries/new");
  const c = await page.evaluate(() => ({ credit: getComputedStyle(document.getElementById("entry-total-credit")).color, debit: getComputedStyle(document.getElementById("entry-total-debit")).color, bg: getComputedStyle(document.getElementById("entry-total-debit").closest(".card, .modern-panel, .record-section") || document.body).backgroundColor }));
  console.log("      dark totals:", JSON.stringify(c));
  check("P0-4", "dark totals use theme tokens (not #c2410c / #0f766e)", c.credit !== "rgb(15, 118, 110)" && c.debit !== "rgb(194, 65, 12)");
  await ctx.close();
}

// P0-8 order edit lines
{
  const { ctx, page } = await open("light", "desktop", "/accounts-receivable/orders/3/edit");
  const w = await page.evaluate(() => [...document.querySelector("main .row-trash").children].map((c) => Math.round(c.getBoundingClientRect().width)));
  check("P0-8", "order edit line: all inputs have width", w.slice(0, -1).every((x) => x > 80) && w.at(-1) < 60, w.join(","));
  await page.screenshot({ path: "out/screens/p0-8-order-edit-after.png", fullPage: true });
  await ctx.close();
}
{
  const { ctx, page } = await open("light", "desktop", "/accounts-payable/3");
  const r = await page.evaluate(() => { const w = document.querySelector(".ap-inst-table-wrap"); return { scroll: w.scrollWidth > w.clientWidth, bg: getComputedStyle(w).backgroundImage.includes("gradient") }; });
  check("P0-8", "installments table scrolls and shows edge cue", r.scroll && r.bg, JSON.stringify(r));
  await page.locator(".ap-inst-table-wrap").screenshot({ path: "out/screens/p0-8-installments-after.png" });
  await ctx.close();
}

// P0-9 mobile
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: (await import("./lib/session.mjs")).STATE });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(BASE + "/users");
  await settle(page);
  const first = await page.evaluate(() => {
    const s = document.getElementById("left-sidebar");
    const cc = s.querySelector("[data-sidebar=content-container]");
    return { state: s.getAttribute("data-state"), drawerVisible: getComputedStyle(cc).display !== "none" && cc.getBoundingClientRect().width > 0, mainWidth: Math.round(document.querySelector("main").getBoundingClientRect().width), sidebarW: Math.round(s.querySelector("[data-sidebar=sidebar]").getBoundingClientRect().width) };
  });
  check("P0-9", "first visit: drawer closed, no rail, main ≥ 380px", first.state === "collapsed" && !first.drawerVisible && first.sidebarW === 0 && first.mainWidth >= 380, JSON.stringify(first));
  await page.screenshot({ path: "out/screens/p0-9-mobile-after.png" });
  // open, then navigate with a link
  await page.click(".header-toggle button");
  await page.waitForTimeout(400);
  const open_ = await page.evaluate(() => { const cc = document.querySelector("#left-sidebar [data-sidebar=content-container]"); return { visible: getComputedStyle(cc).display !== "none" && cc.getBoundingClientRect().width > 200, stored: localStorage.getItem("left-sidebar-open") }; });
  check("P0-9", "toggle opens the drawer", open_.visible, JSON.stringify(open_));
  check("P0-9", "mobile toggle doesn't persist the desktop preference", open_.stored === null || open_.stored === "open" && false || open_.stored === null, String(open_.stored));
  await page.screenshot({ path: "out/screens/p0-9-mobile-open-after.png" });
  await page.click('#left-sidebar a[href="/organizations"], #left-sidebar [data-sidebar-href="/organizations"]');
  await page.waitForTimeout(1200);
  const closed = await page.evaluate(() => document.getElementById("left-sidebar").getAttribute("data-state"));
  check("P0-9", "using a link closes the drawer", closed === "collapsed", closed);
  await ctx.close();

  // desktop keeps its stored preference
  const ctxD = await context(browser, "desktop");
  const pd = await ctxD.newPage();
  await pd.goto(BASE + "/users");
  await settle(pd);
  const d = await pd.evaluate(() => ({ state: document.getElementById("left-sidebar").getAttribute("data-state"), w: Math.round(document.querySelector("#left-sidebar [data-sidebar=sidebar]").getBoundingClientRect().width) }));
  check("P0-9", "desktop sidebar unchanged (expanded)", d.state === "expanded" && d.w > 200, JSON.stringify(d));
  await ctxD.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
