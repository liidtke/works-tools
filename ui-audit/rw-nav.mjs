import { open, settle, BASE } from "./rw-lib.mjs";
const theme = process.argv[2] || "light";
const { browser, page } = await open({ theme });
await page.goto(BASE + "/service-requests/1"); await settle(page);
await page.locator(".page-hero >> text=Mais ações").first().click(); await page.waitForTimeout(400);
await page.screenshot({ path: "out/rw/nav-more.png", clip: {x:0,y:0,width:1440,height:600} });
await page.keyboard.press("Escape"); await page.mouse.click(700,500);
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0,0); });
await page.waitForTimeout(3500);
const act = () => page.$eval(".section-nav a[aria-current]", a => a.textContent);
const trace = [];
for (const y of [0, 500, 1000, 1500, 2000, 2600, 3200, 9999]) { await page.evaluate(y => window.scrollTo({top:y, behavior:"instant"}), y); await page.waitForTimeout(250); trace.push(y + ":" + await act()); }
console.log(trace.join(" | "));
await page.evaluate(() => window.scrollTo({top:0, behavior:"instant"})); await page.waitForTimeout(300);
await page.click('.section-nav a[href="#attachments"]');
const seen = new Set(); for (let i = 0; i < 20; i++) { seen.add(await act()); await page.waitForTimeout(80); }
console.log("after click attachments, seen:", [...seen], "scrollY", await page.evaluate(() => scrollY));
await page.screenshot({ path: "out/rw/nav-click.png" });
await page.click('.section-nav a[href="#items"]'); await page.waitForTimeout(1500);
console.log("items ->", await act());
await page.screenshot({ path: "out/rw/nav-items.png", clip:{x:0,y:0,width:1440,height:300} });
console.log(page.errs);
await browser.close();
