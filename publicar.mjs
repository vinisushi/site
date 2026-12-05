// Monta a pasta "publicar": a versão do site que vai para a hospedagem.
// O index.html daqui continua fácil de editar; a cópia em "publicar" sai enxuta e rápida
// (Foundation: Sites/velocidade-e-imagens): CSS e JS minificados, HTML sem espaços sobrando,
// só as imagens que a página usa, e o .htaccess com compressão e cache.
//
// Como rodar (dentro desta pasta):  node publicar.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
// O esbuild já vem instalado no projeto do sistema (vini-club-pro), três pastas acima
// (marketing-e-documentos/landing-page/site-vini-sushi).
const require = createRequire(join(aqui, "../../../vini-club-pro/package.json"));
const esbuild = require("esbuild");

let html = readFileSync(join(aqui, "index.html"), "utf8");
const antes = Buffer.byteLength(html);

// 1. CSS de cada <style>, minificado
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => "<style>" + esbuild.transformSync(css, { loader: "css", minify: true }).code.trim() + "</style>");
// 2. JS de cada <script> sem src, minificado
html = html.replace(/<script>([\s\S]*?)<\/script>/g, (_, js) => "<script>" + esbuild.transformSync(js, { loader: "js", minify: true }).code.trim() + "</script>");
// 3. HTML: sem comentários e sem espaços repetidos (o CSS e o JS já foram, e não há <pre> nem <textarea>)
const guardados = [];
html = html.replace(/<(style|script)>[\s\S]*?<\/\1>/g, (m) => `\u0000${guardados.push(m) - 1}\u0000`);
html = html.replace(/<!--[\s\S]*?-->/g, "").replace(/\s+/g, " ").trim();
html = html.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
// 4. Pasta nova, só com o que a página usa
const destino = join(aqui, "publicar");
rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
writeFileSync(join(destino, "index.html"), html);
const usados = new Set([...html.matchAll(/(?:img|fontes)\/[\w./-]+\.(?:webp|png|jpg|woff2|svg)/g)].map((m) => m[0]));
for (const f of usados) {
  if (!existsSync(join(aqui, f))) throw new Error("A página usa um arquivo que não existe: " + f);
  mkdirSync(dirname(join(destino, f)), { recursive: true });
  copyFileSync(join(aqui, f), join(destino, f));
}

// 5. Compressão e cache na hospedagem (Apache)
writeFileSync(join(destino, ".htaccess"), `# Velocidade (Foundation: Sites/velocidade-e-imagens)
<IfModule mod_brotli.c>
  AddOutputFilterByType BROTLI_COMPRESS text/html text/css application/javascript image/svg+xml
</IfModule>
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml
</IfModule>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "\\.(webp|png|jpg|woff2)$">
    Header set Cache-Control "public, max-age=31536000"
  </FilesMatch>
</IfModule>
AddType font/woff2 .woff2
AddType image/webp .webp
`);

console.log(`index.html: ${(antes / 1024).toFixed(0)} KB -> ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
console.log(`${usados.size} arquivos copiados para "publicar"`);
