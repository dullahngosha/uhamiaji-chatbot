// Inapakua picha za mbuga (Unsplash) kwenda www/img/parks/ kabla ya kujenga APK / installer.
// Inaendeshwa kwenye GitHub Actions: node scripts/fetch-parks.js
const fs = require('fs'), path = require('path'), https = require('https');
global.window = {};
const parks = require('../www/js/parks.js');
const out = path.join(__dirname, '..', 'www', 'img', 'parks');
fs.mkdirSync(out, { recursive: true });
const get = (url, dest, n = 0) => new Promise((res, rej) => {
  https.get(url, { headers: { 'User-Agent': 'kalenda-uhamiaji-build' } }, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && n < 5) { r.resume(); return res(get(r.headers.location, dest, n + 1)); }
    if (r.statusCode !== 200) { r.resume(); return rej(new Error(url + ' -> ' + r.statusCode)); }
    const f = fs.createWriteStream(dest); r.pipe(f); f.on('finish', () => f.close(res)); f.on('error', rej);
  }).on('error', rej);
});
(async () => {
  let ok = 0;
  for (const p of parks) {
    const dest = path.join(out, p.f + '.jpg');
    if (fs.existsSync(dest) && fs.statSync(dest).size > 50000) { ok++; continue; }
    const url = `https://images.unsplash.com/${p.u}?w=1920&h=1080&fit=crop&crop=entropy&q=76&fm=jpg`;
    for (let t = 1; t <= 3; t++) {
      try { await get(url, dest); const s = fs.statSync(dest).size; if (s < 50000) throw new Error('ndogo mno ' + s); console.log('✓', p.f, Math.round(s / 1024) + 'KB'); ok++; break; }
      catch (e) { console.warn('jaribio', t, p.f, e.message); try { fs.unlinkSync(dest); } catch (_) {} }
    }
  }
  console.log(`Picha ${ok}/${parks.length} zipo.`);
  if (ok < Math.ceil(parks.length * 0.6)) { console.error('Picha nyingi zimeshindwa kupakuliwa'); process.exit(1); }
})();
