// Checks dark-mode icon filters, focus visibility, Escape on dialogs, and input font size on mobile.
import { launch, context, settle, BASE } from "./lib/session.mjs";

const { browser } = await launch();
const out = {};

// Dark mode: img.icon without an invert filter, per page sample.
{
  const ctx = await context(browser, "desktop", "dark");
  const page = await ctx.newPage();
  out.darkIcons = {};
  for (const url of ["/dev/design-system", "/users", "/accounts-payable", "/accounts-payable/3"]) {
    await page.goto(BASE + url);
    await settle(page);
    out.darkIcons[url] = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll("img")].filter((i) => i.offsetParent && /\/static\/icons\//.test(i.src));
      const plain = imgs.filter((i) => !/invert/.test(getComputedStyle(i).filter));
      return { total: imgs.length, notInverted: plain.length, examples: [...new Set(plain.map((i) => i.src.split("/").pop() + " in " + (i.closest("[class]")?.className || "").toString().slice(0, 30)))].slice(0, 6) };
    });
  }
  await ctx.close();
}

// Focus ring on keyboard focus.
{
  const ctx = await context(browser, "desktop", "light");
  const page = await ctx.newPage();
  await page.goto(BASE + "/users");
  await settle(page);
  out.focus = [];
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    out.focus.push(
      await page.evaluate(() => {
        const e = document.activeElement;
        const c = getComputedStyle(e);
        return `${e.tagName.toLowerCase()}:${(e.innerText || e.getAttribute("aria-label") || e.placeholder || "").trim().slice(0, 18)} outline=${c.outlineStyle}/${c.outlineWidth}/${c.outlineColor} shadow=${c.boxShadow === "none" ? "none" : "yes"}`;
      })
    );
  }
  // Escape closes dialog and focus returns to opener?
  await page.goto(BASE + "/users");
  await settle(page);
  const opener = page.locator('main button[onclick*="showModal"]').first();
  await opener.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  out.dialogFocusAfterOpen = await page.evaluate(() => document.activeElement.tagName + "#" + document.activeElement.id);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  out.dialogOpenAfterEscape = await page.evaluate(() => !!document.querySelector("dialog[open]"));
  out.focusAfterEscape = await page.evaluate(() => (document.activeElement.innerText || document.activeElement.tagName).trim().slice(0, 30));
  await ctx.close();
}

// Mobile: input font sizes (iOS zooms below 16px) and first-visit sidebar.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: (await import("./lib/session.mjs")).STATE });
  const page = await ctx.newPage();
  await page.goto(BASE + "/users");
  await settle(page);
  out.mobileFirstVisit = await page.evaluate(() => {
    const s = document.getElementById("left-sidebar");
    const a = s && s.querySelector("[data-sidebar='sidebar']");
    const r = a ? a.getBoundingClientRect() : null;
    return { state: s && s.getAttribute("data-state"), width: r && Math.round(r.width), coversMain: r ? r.right > 200 : null };
  });
  await page.screenshot({ path: "out/screens/shell-users-first-visit-mobile.png" });
  await ctx.close();
  const ctx2 = await context(browser, "mobile");
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + "/users");
  await settle(p2);
  out.mobileCollapsed = await p2.evaluate(() => {
    const a = document.querySelector("#left-sidebar [data-sidebar='sidebar']");
    const m = document.querySelector("main");
    return { railWidth: a && Math.round(a.getBoundingClientRect().width), mainWidth: Math.round(m.getBoundingClientRect().width), inputFont: getComputedStyle(document.querySelector("main input")).fontSize };
  });
  await ctx2.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 2));
