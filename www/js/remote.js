/* Maudhui ya mtandaoni: tips, Mjue Jirani Yako, maswali na sikukuu husasishwa bila kujenga app upya.
   Chanzo: maudhui.json kwenye tawi `kalenda-maudhui` la GitHub. Nakala ya mwisho huhifadhiwa kwenye kifaa;
   bila intaneti app inatumia nakala hiyo, au maudhui ya ndani (data.js) ikiwa haijawahi kupakua. */
(function () {
  'use strict';
  const D = window.KU_DATA;
  if (!D) return;
  const SRC = [
    'https://raw.githubusercontent.com/dullahngosha/uhamiaji-chatbot/kalenda-maudhui/maudhui.json',
    'https://cdn.jsdelivr.net/gh/dullahngosha/uhamiaji-chatbot@kalenda-maudhui/maudhui.json'
  ];
  const KEY = 'ku.maudhui', KEY_AT = 'ku.maudhui.at', EVERY = 6 * 3600e3;
  const LOCAL = { tips: D.tips.slice(), jirani: D.jirani.slice(), quiz: D.quiz.slice() };
  let extraHol = {};

  const str = (v, n) => typeof v === 'string' && v.trim() && v.length <= n;
  const clean = o => {
    if (!o || typeof o !== 'object' || o.schema !== 1) return null;
    const out = { version: str(o.version, 40) ? o.version : '' };
    const card = x => x && str(x.t, 160) && str(x.d, 600) ? { t: x.t.trim(), d: x.d.trim() } : null;
    const list = (a, f, max) => Array.isArray(a) ? a.slice(0, max).map(f).filter(Boolean) : [];
    const tips = list(o.tips, card, 300), jirani = list(o.jirani, card, 100);
    const quiz = list(o.quiz, q => q && str(q.q, 300) && Array.isArray(q.a) && q.a.length >= 2 && q.a.length <= 6 && q.a.every(a => str(a, 200)) && Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length ? { q: q.q.trim(), a: q.a.map(a => a.trim()), c: q.c } : null, 200);
    if (tips.length >= 3) out.tips = tips;
    if (jirani.length >= 2) out.jirani = jirani;
    if (quiz.length >= 3) out.quiz = quiz;
    out.holidays = {};
    if (o.holidays && typeof o.holidays === 'object') Object.keys(o.holidays).slice(0, 400).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && str(o.holidays[k], 80)) out.holidays[k] = o.holidays[k].trim(); });
    return out.tips || out.jirani || out.quiz || Object.keys(out.holidays).length ? out : null;
  };
  const apply = m => {
    // badilisha ndani ya safu zile zile ili app iendelee kuzitumia bila kubadilisha marejeo
    ['tips', 'jirani', 'quiz'].forEach(k => { const src = m && m[k] ? m[k] : LOCAL[k]; D[k].splice(0, D[k].length, ...src); });
    extraHol = (m && m.holidays) || {};
    D.contentVersion = (m && m.version) || '';
  };

  // Sikukuu za ziada (mfano za Kiislamu zinazotegemea mwezi) zinaongezwa juu ya zile za kudumu
  const baseHol = window.KU_holidays;
  window.KU_holidays = function (year) {
    const map = baseHol(year), pre = year + '-';
    Object.keys(extraHol).forEach(k => { if (k.startsWith(pre)) map[k] = map[k] && !map[k].includes(extraHol[k]) ? map[k] + ' · ' + extraHol[k] : extraHol[k]; });
    return map;
  };

  try { const c = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); if (c) apply(c); } catch (e) {}

  async function pull(force) {
    if (!force && Date.now() - (+localStorage.getItem(KEY_AT) || 0) < EVERY) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    for (const u of SRC) {
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
        const r = await fetch(u + '?t=' + Math.floor(Date.now() / 600000), { cache: 'no-store', signal: ctl.signal });
        clearTimeout(to);
        if (!r.ok) continue;
        const txt = await r.text();
        if (txt.length > 400000) continue;
        const c = clean(JSON.parse(txt));
        if (!c) continue;
        localStorage.setItem(KEY_AT, String(Date.now()));
        const changed = localStorage.getItem(KEY) !== txt;
        if (changed) { localStorage.setItem(KEY, txt); apply(c); window.dispatchEvent(new CustomEvent('ku-maudhui', { detail: { version: c.version } })); }
        return changed;
      } catch (e) {}
    }
    return false;
  }
  window.KU_content = { pull, version: () => D.contentVersion || '' };
  const start = () => setTimeout(() => pull(false), 4000);
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  window.addEventListener('online', () => pull(false));
  setInterval(() => pull(false), EVERY);
})();
