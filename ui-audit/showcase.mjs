// Captures /dev/design-system sections, dialogs and a toast. Writes showcase-*.png and out/showcase.json.
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE, OUT, SCREENS } from "./lib/session.mjs";

const { browser } = await launch();
const result = { dialogs: {}, status: null };

for (const [theme, width] of [["light", "desktop"], ["dark", "desktop"], ["light", "mobile"]]) {
  const ctx = await context(browser, width, theme);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const resp = await page.goto(BASE + "/dev/design-system");
  if (theme === "light" && width === "desktop") result.status = resp.status();
  await settle(page);
  const suffix = theme === "dark" ? "dark-desktop" : width;
  await page.screenshot({ path: path.join(SCREENS, `showcase-page-${suffix}.png`), fullPage: true });
  // Element captures scroll the page; keep the sticky site header out of them.
  await page.addStyleTag({ content: ".site-header{position:static!important}" });
  const ids = await page.$$eval(".ds-block", (els) => els.map((e) => e.id));
  for (const id of ids) {
    if (width === "mobile" && !["headers", "menus", "tables", "dialogs", "wizard", "sections"].includes(id)) continue;
    const name = id === "colors" || id === "type" || id === "shape" || id === "spacing" ? `foundations-${id}` : id;
    await page.locator(`#${id}`).screenshot({ path: path.join(SCREENS, `showcase-${name}-${suffix}.png`) });
  }
  if (theme === "light" && width === "desktop") {
    // Foundations overview: first four blocks together.
    const box = await page.evaluate(() => {
      const a = document.getElementById("colors").getBoundingClientRect();
      const b = document.getElementById("spacing").getBoundingClientRect();
      return { x: a.x, y: a.y + window.scrollY, width: a.width, height: b.bottom - a.top };
    });
    await page.screenshot({ path: path.join(SCREENS, "showcase-foundations-desktop.png"), clip: box, fullPage: true });
  }
  // Dialogs: open each, measure, capture.
  for (const size of ["Small", "Medium", "Large", "Wide"]) {
    const id = `ds-dialog-${size}`;
    await page.evaluate((i) => document.getElementById(i).showModal(), id);
    await page.waitForTimeout(250);
    const w = await page.evaluate((i) => Math.round(document.querySelector(`#${i} > div`).getBoundingClientRect().width), id);
    result.dialogs[`${size}/${suffix}`] = w;
    if (width === "desktop" && theme === "light") await page.screenshot({ path: path.join(SCREENS, `showcase-dialog-${size.toLowerCase()}-desktop.png`) });
    await page.evaluate((i) => document.getElementById(i).close(), id);
  }
  if (width === "desktop" && theme === "light") {
    await page.evaluate(() => document.getElementById("ds-hand-dialog").showModal());
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENS, "showcase-dialog-handbuilt-desktop.png") });
    await page.evaluate(() => document.getElementById("ds-hand-dialog").close());
    // Toast: trigger Toasts.success "Usuário criado".
    await page.locator("#feedback").scrollIntoViewIfNeeded();
    await page.click('button[hx-get$="/toast/success"]');
    await page.waitForSelector("#toaster .toast, #toaster [role=status], #toaster > *", { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
    result.toastText = await page.evaluate(() => document.getElementById("toaster").innerText.trim());
    await page.screenshot({ path: path.join(SCREENS, "showcase-toast-desktop.png") });
    // Menu open.
    await page.locator("#menus").scrollIntoViewIfNeeded();
    await page.click("#ds-menu-trigger");
    await page.waitForTimeout(300);
    await page.locator("#menus").screenshot({ path: path.join(SCREENS, "showcase-menus-open-desktop.png") });
    await page.keyboard.press("Escape");
    // Combobox open.
    await page.click("#ds-combo-input");
    await page.waitForTimeout(300);
    await page.locator("#selects").screenshot({ path: path.join(SCREENS, "showcase-selects-open-desktop.png") });
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "showcase.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
