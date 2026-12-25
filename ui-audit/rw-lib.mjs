import { launch, context, settle, BASE, STATE } from "./lib/session.mjs";
import fs from "node:fs";
import path from "node:path";
export { settle, BASE };
const R = process.env.RW_CSS_ROOT || "/home/aldo/Projects/works/";
const parse = (fsproj, re) => [...fs.readFileSync(R + fsproj, "utf8").matchAll(re)].map((m) => ({ file: m[1].replace("$(MSBuildThisFileDirectory)", path.dirname(R + fsproj) + "/"), layer: m[2] }));
const gw = (re) => parse("Works.App.Gateway/Works.App.Gateway.fsproj", re).map((x) => ({ ...x, file: x.file.startsWith("/") ? x.file : R + "Works.App.Gateway/" + x.file }));
function bundleCss(items) { const layers = [...new Set(items.map((i) => i.layer))]; return `@layer ${layers.join(", ")};\n` + items.map((i) => `@layer ${i.layer} {\n${fs.readFileSync(i.file, "utf8")}\n}\n`).join(""); }
export function liveAssets() {
  const css = bundleCss(gw(/GlobalCssInput Include="([^"]+)" Layer="([^"]+)"/g));
  const js = gw(/GlobalJsInput Include="([^"]+)"()/g).map((i) => ";\n" + fs.readFileSync(i.file, "utf8")).join("");
  const appCss = bundleCss(parse("Works.App/Works.App.fsproj", /AppCssInput Include="([^"]+)" Layer="([^"]+)"/g));
  const appJs = parse("Works.App/Works.App.fsproj", /AppJsInput Include="([^"]+)"()/g).map((i) => ";\n" + fs.readFileSync(i.file, "utf8")).join("");
  return { css, js, appCss, appJs };
}
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
export async function open({ w = "desktop", theme = "light", live = true } = {}) {
  const { browser } = await launch();
  // "phone" = real mobile shell (server picks it from the user agent); "mobile" = desktop shell at 390px.
  const ctx = w === "phone"
    ? await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: IPHONE, isMobile: true, hasTouch: true, deviceScaleFactor: 1, storageState: STATE, colorScheme: theme === "dark" ? "dark" : "light" })
    : await context(browser, w, theme);
  if (w === "phone") await ctx.addInitScript((t) => { try { localStorage.setItem("works.theme", t); } catch (_) {} }, theme);
  if (live) {
    await ctx.route(/\/static\/(app\/)?(global|app)\.(css|js)|\/static\/app\/js\/app\.js|\/static\/.*\/app\.(css|js)/, async (route) => {
      const u = route.request().url(); const a = liveAssets();
      const isCss = /\.css/.test(u.split("?")[0]);
      const isApp = /\/app\.(css|js)/.test(u) || /static\/app/.test(u);
      const body = isCss ? (isApp ? a.appCss : a.css) : (isApp ? a.appJs : a.js);
      await route.fulfill({ status: 200, contentType: isCss ? "text/css" : "application/javascript", body });
    });
  }
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  page.errs = errs;
  return { browser, ctx, page };
}
