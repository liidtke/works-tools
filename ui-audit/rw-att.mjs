import { open, settle, BASE } from "./rw-lib.mjs";
const theme = process.argv[2] || "light";
const { browser, page } = await open({ theme });
await page.goto(BASE + "/service-requests/1"); await settle(page); await page.waitForTimeout(3000);
const n = await page.locator("#attachments .ap-file").count();
if (n < 2) { for (const f of ["/tmp/orcamento-fornecedor.pdf"]) { await page.setInputFiles("#attachments .ap-file-input", f); await page.waitForTimeout(1500); } }
await page.locator("#attachments").scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await page.locator("#attachments").screenshot({ path: "out/rw/att-" + theme + ".png" });
await page.locator("#attachments .ap-file-open").first().click(); await page.waitForTimeout(600);
await page.screenshot({ path: "out/rw/att-preview-" + theme + ".png" });
console.log(page.errs);
await browser.close();
