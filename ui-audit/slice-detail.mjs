// Compares detail pages and partials between two running instances (old vs new build).
// Ids are scraped from list pages of the first instance. Prints status and whether visible text matches.
// Usage: node slice-detail.mjs <oldUrl> <oldState> <newUrl> <newState>
import { chromium } from "playwright";

const [oldUrl, oldState, newUrl, newState] = process.argv.slice(2);
const browser = await chromium.launch();
const oldCtx = await browser.newContext({ storageState: oldState });
const newCtx = await browser.newContext({ storageState: newState });

const fetchText = async (ctx, url, partial) => {
  const res = await ctx.request.get(url, { headers: partial ? { "HX-Request": "true" } : {} });
  const html = await res.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/\?v=\d+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { status: res.status(), html, text };
};

const firstIds = async (path, pattern, n = 2) => {
  const { html } = await fetchText(oldCtx, oldUrl + path, path.includes("/partials"));
  return [...new Set([...html.matchAll(pattern)].map((m) => m[1]))].slice(0, n);
};

const targets = [];
for (const id of await firstIds("/accounts-payable", /\/accounts-payable\/(\d+)/g)) {
  targets.push(`/accounts-payable/${id}`, `/links/partials/document/${id}`);
}
for (const id of await firstIds("/service-requests", /\/service-requests\/(\d+)/g)) targets.push(`/service-requests/${id}`);
for (const id of await firstIds("/accounts-receivable/orders", /\/accounts-receivable\/orders\/(\d+)/g)) targets.push(`/accounts-receivable/orders/${id}`);
for (const id of await firstIds("/teams", /\/teams\/(\d+)/g)) targets.push(`/teams/${id}`);
for (const id of await firstIds("/accounts-payable/payments", /\/accounts-payable\/payments\/(\d+)/g)) targets.push(`/accounts-payable/payments/${id}`);
for (const id of await firstIds("/persons", /\/persons\/(\d+)/g)) targets.push(`/persons/${id}`);
for (const id of await firstIds("/products", /\/products\/(\d+)/g)) targets.push(`/products/${id}`);
targets.push("/accounts-receivable/contracts", "/accounts-receivable/receipts", "/accounts-receivable/installments");

let same = 0;
for (const t of targets) {
  const partial = t.includes("/partials");
  const a = await fetchText(oldCtx, oldUrl + t, partial);
  const b = await fetchText(newCtx, newUrl + t, partial);
  const equal = a.status === b.status && a.text === b.text;
  if (equal) same++;
  console.log(equal ? "same" : "DIFF", a.status, b.status, t, equal ? "" : `(${a.text.length} vs ${b.text.length} chars)`);
}
console.log(`${same}/${targets.length} identical`);
await browser.close();
