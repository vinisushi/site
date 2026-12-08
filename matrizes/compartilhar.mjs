// Gera img/compartilhar.jpg (1200x630) a partir de matrizes/compartilhar.html.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const aqui = dirname(fileURLToPath(import.meta.url));
// O Playwright já vem instalado nas ferramentas do site do clube, ao lado desta pasta.
const require = createRequire(join(aqui, "../../site-vini-club/ferramentas/package.json"));
const { chromium } = require("playwright");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(pathToFileURL(join(aqui, "compartilhar.html")).href);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.screenshot({ path: join(aqui, "../img/compartilhar.jpg"), type: "jpeg", quality: 88 });
await b.close();
console.log("ok");
