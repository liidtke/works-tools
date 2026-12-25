// Interactive state recipes. Each recipe detects whether it applies to the page,
// performs a non-destructive interaction (never submits) and returns true when a
// screenshot should be taken. Recipes run on a fresh load of the page.
import { settle } from "./lib/session.mjs";

const visibleDialog = (page) =>
  page.waitForFunction(() => [...document.querySelectorAll("dialog[open] > *")].some((d) => d.getBoundingClientRect().width > 0), null, { timeout: 8000 });

async function first(page, selector) {
  const loc = page.locator(selector);
  const n = await loc.count();
  for (let i = 0; i < n; i++) if (await loc.nth(i).isVisible()) return loc.nth(i);
  return null;
}

export const recipes = [
  {
    name: "add-dialog",
    widths: ["desktop", "mobile"],
    async run(page) {
      const btn = await first(page, 'main button[onclick*="showModal"]');
      if (!btn) return false;
      await btn.click();
      await visibleDialog(page);
      await settle(page);
      return true;
    },
  },
  {
    name: "edit-dialog",
    widths: ["desktop", "mobile"],
    async run(page) {
      const btn = await first(page, 'main button[hx-get]:has-text("Editar"), main a[hx-get]:has-text("Editar")');
      if (!btn) return false;
      await btn.click();
      await visibleDialog(page);
      await settle(page);
      return true;
    },
  },
  {
    name: "dropdown",
    widths: ["desktop"],
    async run(page) {
      const btn = await first(page, 'main [aria-haspopup="menu"]');
      if (!btn) return false;
      await btn.click();
      await page.waitForTimeout(400);
      return true;
    },
  },
  {
    name: "combobox",
    widths: ["desktop"],
    async run(page) {
      const input = await first(page, "main .combo input[role=combobox], main .combo input:not([type=hidden])");
      if (!input) return false;
      await input.click();
      await settle(page);
      return true;
    },
  },
  {
    name: "search-empty",
    widths: ["desktop", "mobile"],
    async run(page) {
      const input = await first(page, 'main .modern-toolbar input[type="search"], main .modern-toolbar .input-group input, main input[type="search"]');
      if (!input) return false;
      await input.fill("zzqxw");
      await input.press("Space");
      await page.waitForTimeout(900);
      await settle(page);
      return true;
    },
  },
  {
    name: "tabs",
    widths: ["desktop"],
    multi: true,
    async run(page, shoot) {
      const tabs = page.locator('main [role="tab"]:visible');
      const n = Math.min(await tabs.count(), 8);
      if (n < 2) return false;
      for (let i = 1; i < n; i++) {
        await tabs.nth(i).click().catch(() => {});
        await settle(page);
        await shoot(`tab${i + 1}`);
      }
      return false;
    },
  },
  {
    name: "wizard",
    widths: ["desktop", "mobile"],
    multi: true,
    async run(page, shoot) {
      const panels = page.locator(".ap-wizard-panel");
      const n = Math.min(await panels.count(), 6);
      if (n < 2) return false;
      // Validation state: press the next button on an empty first step.
      const next = await first(page, "[data-ap-wizard-next], [data-ow-wizard-next], [data-sr-wizard-next]");
      if (next) {
        await next.click().catch(() => {});
        await page.waitForTimeout(400);
        await shoot("validation");
      }
      // Steps are gated by validation, so reveal each panel directly to document its layout.
      for (let i = 1; i < n; i++) {
        await page.evaluate((idx) => {
          const ps = [...document.querySelectorAll(".ap-wizard-panel")];
          ps.forEach((p, j) => (j === idx ? p.removeAttribute("hidden") : p.setAttribute("hidden", "hidden")));
          const steps = [...document.querySelectorAll(".ap-wizard-step")];
          steps.forEach((s, j) => (j === idx ? s.setAttribute("aria-current", "step") : s.removeAttribute("aria-current")));
        }, i);
        await page.waitForTimeout(200);
        await shoot(`step${i + 1}`);
      }
      return false;
    },
  },
];

/** Shell-level states captured once (on the home page). */
export const shellRecipes = [
  {
    name: "theme-menu",
    async run(page) {
      await page.click("#theme-select-trigger");
      await page.waitForTimeout(400);
      return true;
    },
  },
  {
    name: "user-menu",
    async run(page) {
      const btn = page.locator('.header-actions [aria-haspopup="menu"]').last();
      await btn.click();
      await page.waitForTimeout(400);
      return true;
    },
  },
  {
    name: "org-select",
    async run(page) {
      await page.click("#org-select-btn");
      await visibleDialog(page);
      await settle(page);
      return true;
    },
  },
  {
    name: "sidebar-collapsed",
    async run(page) {
      await page.click(".header-toggle button");
      await page.waitForTimeout(500);
      return true;
    },
  },
];
