import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

export const BASE = process.env.WORKS_URL || "http://localhost:5168";
export const ROOT = path.resolve(new URL("..", import.meta.url).pathname);
export const OUT = path.join(ROOT, "out");
export const SCREENS = path.join(OUT, "screens");
export const STATE = process.env.WORKS_STATE || path.join(ROOT, "storageState.json");
export const WIDTHS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

fs.mkdirSync(SCREENS, { recursive: true });

export async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
}

async function login(page) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', "admin@admin.com");
  await page.fill('input[name="password"]', "admin");
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 }), page.click('button[form="lo"][type="submit"]')]);
  await settle(page);
}

async function selectOrganization(page) {
  await page.click("#org-select-btn");
  await page.waitForSelector("#select-dialog[open]", { state: "attached", timeout: 10000 });
  await settle(page);
  await page.screenshot({ path: path.join(OUT, "debug-org-select.png") });
  await page.locator("#org-input").click({ force: true });
  const options = page.locator("#org-listbox [role=option]");
  await options.first().waitFor({ state: "attached", timeout: 10000 });
  // WORKS_ORG picks an organization by name; default is the first option.
  const first = process.env.WORKS_ORG ? options.filter({ hasText: process.env.WORKS_ORG }).first() : options.first();
  await first.dispatchEvent("mousedown");
  await page.locator("#select-dialog-submit").click({ force: true });
  await page.waitForSelector("#select-dialog", { state: "detached", timeout: 10000 });
  return (await page.textContent("#org-select-btn")).trim();
}

/** Logs in, selects the first organization and saves the browser state. */
export async function createSession(browser) {
  const ctx = await browser.newContext({ viewport: WIDTHS.desktop });
  const page = await ctx.newPage();
  await login(page);
  const org = await selectOrganization(page);
  await ctx.storageState({ path: STATE });
  await ctx.close();
  return org;
}

export async function launch() {
  const browser = await chromium.launch();
  const org = await createSession(browser);
  return { browser, org };
}

export async function context(browser, width = "desktop", theme = "light") {
  const ctx = await browser.newContext({ viewport: WIDTHS[width], storageState: STATE, colorScheme: theme === "dark" ? "dark" : "light" });
  await ctx.addInitScript(
    ([t, w]) => {
      try {
        localStorage.setItem("works.theme", t);
        // On mobile the left sidebar opens over the content until the user closes it once.
        if (w === "mobile") localStorage.setItem("left-sidebar-open", "closed");
      } catch (_) {}
    },
    [theme, width]
  );
  return ctx;
}

export const fileName = (area, name, state, width) => `${area}-${name}-${state}-${width}.png`.replace(/[^a-z0-9.\-]+/gi, "_");
