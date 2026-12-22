// Actualizaciones: con la caché de GitHub Pages (10 min) y el service worker, una versión nueva
// llega sola (al navegar y al volver a la app) y tus datos no se tocan.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), V = path.join(__dirname, 'vend');
let fails = 0, n = 0; const ok = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log('FAIL', name, JSON.stringify(got), 'esperado', JSON.stringify(want)); } else console.log('OK', name); };
let index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), ver = 1;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  let body;
  if (rel === 'index.html') body = index;
  else if (/^vendor\/react(-dom)?\.production\.min\.js$/.test(rel)) body = fs.readFileSync(path.join(V, path.basename(rel)));
  else { try { body = fs.readFileSync(path.join(ROOT, rel)); } catch (e) { res.writeHead(404); return res.end(); } }
  // Como GitHub Pages: guarda 10 minutos y marca la versión con ETag
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(rel)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: rel === 'index.html' ? `"v${ver}"` : '"a"' });
  res.end(req.method === 'HEAD' ? undefined : body);
});
(async () => {
  await new Promise(r => srv.listen(0, r));
  const URL0 = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0); await p.waitForTimeout(800);
  await p.evaluate(() => { localStorage.setItem('budgy-prueba-datos', 'mis datos'); });
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
  await p.reload(); await p.waitForTimeout(800);
  ok('sw controla la página', await p.evaluate(() => !!navigator.serviceWorker.controller), true);
  // Publico una versión nueva
  index = index.replace('<title>', '<meta name="budgy-prueba" content="v2"><title>'); ver = 2;
  // A) Al abrir de nuevo (navegación) llega la nueva aunque el navegador la tenga guardada 10 min
  await p.goto(URL0); await p.waitForTimeout(800);
  ok('navegar trae la versión nueva', await p.evaluate(() => !!document.querySelector('meta[name="budgy-prueba"]')), true);
  // B) Sin navegar (iPhone solo despierta la app): al volver, se revisa y recarga sola
  index = index.replace('content="v2"', 'content="v3"'); ver = 3;
  const setVis = s => p.evaluate(s => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, s);
  await setVis('hidden'); await p.waitForTimeout(16000);
  const nav = p.waitForNavigation({ timeout: 10000 }).then(() => true, () => false);
  await setVis('visible');
  ok('al volver a la app se recarga sola', await nav, true);
  await p.waitForTimeout(800);
  ok('ya trae la versión nueva', await p.evaluate(() => document.querySelector('meta[name="budgy-prueba"]').content), 'v3');
  ok('tus datos siguen ahí', await p.evaluate(() => localStorage.getItem('budgy-prueba-datos')), 'mis datos');
  // Sin versión nueva no recarga
  await setVis('hidden'); await p.waitForTimeout(16000);
  const nav2 = p.waitForNavigation({ timeout: 4000 }).then(() => true, () => false);
  await setVis('visible');
  ok('sin versión nueva no recarga', await nav2, false);
  ok('sin errores', errs, []);
  await b.close(); srv.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL excepción', e.message.split('\n')[0]); process.exit(1); });
