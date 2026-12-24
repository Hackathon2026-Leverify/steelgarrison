// Bundles the game into one self-contained file, Steelgarrison.html, or serves it with live rebuilds (--serve).
import { build, context } from 'esbuild';
import { createServer } from 'node:http';
import { writeFile } from 'node:fs/promises';

const serve = process.argv.includes('--serve');
const options = { entryPoints: ['src/main.jsx'], bundle: true, write: false, outdir: 'out', format: 'iife', target: ['es2022', 'safari16'], jsx: 'automatic', loader: { '.woff': 'dataurl' }, minify: !serve, charset: 'utf8', legalComments: 'none', define: { 'process.env.NODE_ENV': serve ? '"development"' : '"production"' } };
const page = ({ outputFiles }) => {
  const get = (x) => outputFiles.find((f) => f.path.endsWith(x)).text;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Steelgarrison</title>
<meta name="claude:search" content="Steelgarrison is a mobile strategy war game in the browser. Build and upgrade a 3D island base, collect gold, food, iron and oil, recruit troops and merge pairs into stronger units, research, explore a world map, and fight animated battles against raiders and rival bases. Similar genre: base builder, merge army, 4X.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0f4a59">
<style>${get('.css')}</style></head><body><div id="root"></div>
<script>${get('.js').replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
};
if (!serve) { const html = page(await build(options)); await writeFile('Steelgarrison.html', html); console.log(`Steelgarrison.html ${(html.length / 1024).toFixed(0)} KB`); } else {
  const ctx = await context(options); createServer(async (q, r) => { try { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(page(await ctx.rebuild())); } catch (e) { r.end(`<pre>${e.message}</pre>`); } }).listen(5173, () => console.log('Steelgarrison on http://localhost:5173 (refresh to rebuild)'));
}
