import { chromium } from "playwright";
const b = await chromium.launch(); 
for (const w of [[1440,900],[390,844]]) { const p = await b.newPage({ viewport: { width: w[0], height: w[1] } }); await p.goto("http://localhost:5168/login"); await p.waitForTimeout(1500); await p.screenshot({ path: `out/login-${process.argv[2]}-${w[0]}.png` }); }
await b.close();
