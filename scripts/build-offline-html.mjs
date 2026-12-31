import fs from 'node:fs';
import path from 'node:path';

/**
 * 将 dist/ 中的 HTML、CSS、JS 与 App 图标内联为一个零依赖单文件 HTML（dist/fitpulse-offline.html），
 * 兼容根路径（/）与子路径（如 /fitpulse/）构建产物。
 */
const distDir = path.resolve(process.cwd(), 'dist');
const indexPath = path.join(distDir, 'index.html');
const outPath = path.join(distDir, 'fitpulse-offline.html');

if (!fs.existsSync(indexPath)) {
  console.error('请先执行 pnpm build 生成 dist/ 目录');
  process.exit(1);
}

const rawBase = process.env.VITE_BASE_PATH || '/';
const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

function resolveDistFile(assetHref) {
  let rel = assetHref;
  if (basePath !== '/' && rel.startsWith(basePath)) {
    rel = rel.slice(basePath.length);
  }
  rel = rel.replace(/^\.\//, '').replace(/^\//, '');
  return path.join(distDir, rel);
}

let html = fs.readFileSync(indexPath, 'utf8');

// 1. 内联图标 PNG 为 base64 data URI
const iconPath = path.join(distDir, 'icons', 'app-icon.png');
let iconDataUri = '';
if (fs.existsSync(iconPath)) {
  iconDataUri = `data:image/png;base64,${fs.readFileSync(iconPath).toString('base64')}`;
  html = html
    .replaceAll(`${basePath}icons/app-icon.png`, iconDataUri)
    .replaceAll('./icons/app-icon.png', iconDataUri)
    .replaceAll('/icons/app-icon.png', iconDataUri);
}

// 2. 移除 manifest 外链（file:// 协议下无需外链 manifest）
html = html.replace(/<link\s+rel="manifest"[^>]*>\s*/gi, '');

// 3. 内联打包后的 CSS
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (_match, href) => {
    const cssFile = resolveDistFile(href);
    if (!fs.existsSync(cssFile)) return _match;
    const css = fs.readFileSync(cssFile, 'utf8');
    return `<style>\n${css}\n</style>`;
  }
);

// 4. 内联打包后的 JS
html = html.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/gi,
  (_match, src) => {
    const jsFile = resolveDistFile(src);
    if (!fs.existsSync(jsFile)) return _match;
    let js = fs.readFileSync(jsFile, 'utf8');
    if (iconDataUri) {
      js = js
        .replaceAll(`${basePath}icons/app-icon.png`, iconDataUri)
        .replaceAll('/icons/app-icon.png', iconDataUri);
    }
    js = js.replaceAll('</script>', '<\\/script>');
    return `<script type="module">\n${js}\n</script>`;
  }
);

fs.writeFileSync(outPath, html, 'utf8');
const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
console.log(`[offline-html] Built standalone offline file: ${outPath} (${kb} KB)`);
