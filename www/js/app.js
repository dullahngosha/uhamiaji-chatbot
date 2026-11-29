/* Kalenda ya Uhamiaji: mantiki kuu ya app (web, Windows/Electron, Android/Capacitor). */
(function () {
  'use strict';
  const D = window.KU_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Jukwaa (platform) ---------- */
  const desk = window.kuDesk || null;                       // Electron preload
  const cap = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? window.Capacitor : null;
  const dream = /[?&]dream=1/.test(location.search);       // screen saver ya Android (Daydream)
  if (desk) document.body.classList.add('is-desk');
  if (cap) document.body.classList.add('is-and');

  /* ---------- Hifadhi ---------- */
  const KEY = 'ku.v1';
  const defaults = {
    items: [],
    settings: { name: '', wallpaper: false, photoSrc: 'builtin', slideSec: 1800, h24: true, showSec: true, idleMin: 2, sound: 'kengele', urls: [], folder: '', logo: '', keepAwake: true, autoStart: true }
  };
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (desk && desk.isSaver) { try { S = JSON.parse(desk.snapshot()) || S; } catch (e) {} }
  if (!S) {
    S = structuredClone(defaults);
    const t = new Date(); t.setDate(t.getDate() + 1);
    S.items.push({ id: uid(), type: 'kazi', title: 'Karibu! Gusa hapa kuhariri kazi hii', note: 'Ongeza kazi, vikumbusho na alarm zako.', date: ymd(new Date()), time: '', repeat: 'none', pri: 0, createdAt: Date.now() });
    S.items.push({ id: uid(), type: 'kikumbusho', title: 'Kuhakiki tarehe ya mwisho ya pasipoti', note: '', date: ymd(t), time: '09:00', repeat: 'none', pri: 1, createdAt: Date.now() });
  }
  S.settings = Object.assign({}, defaults.settings, S.settings);
  if (!S.v2) { S.v2 = 1; if (!+S.settings.idleMin) S.settings.idleMin = 2; } // toleo 1.1: screen saver ya kujiwasha
  if (!S.v3) { S.v3 = 1; S.settings.slideSec = 1800; }                      // toleo 1.2: picha hubadilika kila dakika 30
  if (!S.settings.name && desk && desk.userName) { try { const u = desk.userName(); if (u) S.settings.name = u; } catch (e) {} }
  const ownerName = () => String(S.settings.name || '').trim().split(/\s+/).slice(0, 2).join(' ');
  const save = () => { if (dream) return; const j = JSON.stringify(S); localStorage.setItem(KEY, j); if (desk && !desk.isSaver) desk.saveSnapshot(j); syncNative(); };

  /* IndexedDB kwa picha zilizopakiwa */
  const idb = {
    db: null,
    open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { const r = indexedDB.open('ku', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(this.db = r.result); r.onerror = rej; }); },
    async all() { const db = await this.open(); return new Promise(res => { const q = db.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); },
    async put(o) { const db = await this.open(); return new Promise(res => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').put(o); t.oncomplete = res; }); },
    async clear() { const db = await this.open(); return new Promise(res => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').clear(); t.oncomplete = res; }); }
  };

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); };

  /* ---------- Muda na tarehe ---------- */
  function fmtTime(d) {
    let h = d.getHours(); const m = pad(d.getMinutes());
    if (S.settings.h24) return { t: `${pad(h)}:${m}`, ap: '' };
    const ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return { t: `${h}:${m}`, ap };
  }
  const fmtHM = hm => { if (!hm) return ''; const [h, m] = hm.split(':').map(Number); const d = new Date(); d.setHours(h, m); const f = fmtTime(d); return f.t + (f.ap ? ' ' + f.ap : ''); };
  const fmtDate = d => `${D.days[d.getDay()]}, ${d.getDate()} ${D.months[d.getMonth()]} ${d.getFullYear()}`;
  const greeting = h => { let g = D.greetings[0][1]; D.greetings.forEach(([hh, t]) => { if (h >= hh) g = t; }); return g; };
  const holCache = {};
  const holidays = y => holCache[y] || (holCache[y] = window.KU_holidays(y));
  const holOf = d => holidays(d.getFullYear())[ymd(d)] || '';
  const dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);

  /* ---------- Matukio (kazi, vikumbusho, alarm) ---------- */
  const ICON = { kazi: '✔️', kikumbusho: '🔔', alarm: '⏰' };
  const TYPE_NAME = { kazi: 'Kazi', kikumbusho: 'Kikumbusho', alarm: 'Alarm' };
  const REP_NAME = { none: '', daily: 'Kila siku', weekdays: 'Jtt hadi Ijm', weekly: 'Kila wiki', monthly: 'Kila mwezi' };

  function occursOn(it, ds) {
    if (!it.date) return false;
    if (it.repeat === 'none' || !it.repeat) return it.date === ds;
    if (ds < it.date) return false;
    const d = parseYmd(ds), s = parseYmd(it.date);
    switch (it.repeat) {
      case 'daily': return true;
      case 'weekdays': return d.getDay() >= 1 && d.getDay() <= 5;
      case 'weekly': return d.getDay() === s.getDay();
      case 'monthly': { const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return d.getDate() === Math.min(s.getDate(), last); }
    }
    return false;
  }
  const isDone = (it, ds) => it.repeat && it.repeat !== 'none' ? !!(it.doneDates && it.doneDates[ds]) : !!it.done;
  function itemsOn(ds) {
    return S.items.filter(it => occursOn(it, ds)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  }
  function lastOccurrence(it, now) {
    if (!it.time || !it.date) return null;
    const [h, m] = it.time.split(':').map(Number);
    for (let back = 0; back <= 31; back++) {
      const d = new Date(now); d.setDate(d.getDate() - back); d.setHours(h, m, 0, 0);
      if (d > now) continue;
      if (occursOn(it, ymd(d))) return d.getTime();
      if (!it.repeat || it.repeat === 'none') { if (ymd(d) < it.date) return null; }
    }
    return null;
  }
  function nextOccurrence(it, now) {
    if (!it.time || !it.date || it.enabled === false) return null;
    const [h, m] = it.time.split(':').map(Number);
    for (let f = 0; f <= 62; f++) {
      const d = new Date(now); d.setDate(d.getDate() + f); d.setHours(h, m, 0, 0);
      if (d <= now) continue;
      const ds = ymd(d);
      if (occursOn(it, ds) && !(it.type === 'kazi' && isDone(it, ds))) return d.getTime();
    }
    return null;
  }

  /* ---------- Sauti ---------- */
  let actx = null, ringTimer = null;
  function ac() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
  function tone(freq, start, dur, type = 'sine', vol = .25) {
    const c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq; o.connect(g); g.connect(c.destination);
    const t = c.currentTime + start; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + .05);
  }
  function playOnce(kind) {
    try {
      if (kind === 'digital') { [0, .18, .36, .54].forEach(s => tone(1760, s, .12, 'square', .12)); }
      else if (kind === 'taratibu') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .35, 1.2, 'sine', .2)); }
      else { [880, 1109, 1319].forEach((f, i) => { tone(f, i * .22, 1.6, 'triangle', .22); tone(f * 2, i * .22, .8, 'sine', .05); }); }
    } catch (e) { /* sauti haipatikani */ }
  }
  const chime = () => { try { tone(988, 0, .9, 'sine', .2); tone(1319, .18, 1.1, 'sine', .18); } catch (e) {} };

  /* ---------- Kengele / vikumbusho vinapolia ---------- */
  let ringing = null;
  function fire(it) {
    if (desk && desk.isSaver) return desk.quit(); // app kuu (tray) italia alarm
    if (dream) return;                            // Android: taarifa (notification) ndiyo inalia
    it.lastFired = Date.now(); delete it.snoozeUntil; save();
    const title = it.title, body = it.note || TYPE_NAME[it.type] + ' · ' + fmtHM(it.time);
    if (!cap && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('⏰ ' + title, { body, silent: it.type === 'alarm' }); } catch (e) {} }
    if (desk) desk.focus(it.type === 'alarm');
    if (it.type === 'alarm' || it.type === 'kikumbusho') {
      ringing = it;
      $('#ringTime').textContent = fmtHM(it.time);
      $('#ringTitle').textContent = title; $('#ringNote').textContent = it.note || '';
      $('#ring').hidden = false;
      if (document.body.classList.contains('saving') && !desk?.isSaver) exitSaver();
      clearInterval(ringTimer);
      if (it.type === 'alarm') { playOnce(S.settings.sound); ringTimer = setInterval(() => playOnce(S.settings.sound), 2200); setTimeout(() => clearInterval(ringTimer), 5 * 60000); }
      else { chime(); }
    } else { chime(); toast('✔️ ' + title); }
  }
  $('#ringStop').onclick = () => { clearInterval(ringTimer); $('#ring').hidden = true; ringing = null; render(); };
  $$('#ring [data-snooze]').forEach(b => b.onclick = () => { const m = +b.dataset.snooze; if (ringing) { ringing.snoozeUntil = Date.now() + m * 60000; save(); toast(`Itakumbusha tena baada ya dakika ${m}`); } clearInterval(ringTimer); $('#ring').hidden = true; ringing = null; });
  function preNotify(it, mins) {
    const msg = `Baada ya dakika ${mins}: ${it.title}`;
    if (desk && desk.isSaver) return;
    if (!cap && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('🔔 Kumbusho la mapema', { body: msg }); } catch (e) {} }
    chime(); toast('🔔 ' + msg);
  }

  function checkDue(now) {
    S.items.forEach(it => {
      if (it.enabled === false) return;
      if (it.snoozeUntil && now >= it.snoozeUntil) return fire(it);
      const pre = +it.pre || 0;
      if (pre && !dream) { const n = nextOccurrence(it, new Date(now)); if (n && n - now <= pre * 60000 && it.preFor !== n) { it.preFor = n; save(); preNotify(it, Math.max(1, Math.round((n - now) / 60000))); } }
      const occ = lastOccurrence(it, new Date(now));
      if (!occ) return;
      if (it.type === 'kazi' && isDone(it, ymd(new Date(occ)))) return;
      const since = Math.max(it.lastFired || 0, it.createdAt || 0, it.editedAt || 0);
      if (occ > since && now - occ < 12 * 3600e3) fire(it);
    });
  }

  /* ---------- Taarifa za Android (LocalNotifications) ---------- */
  async function syncNative() {
    if (!cap || !cap.Plugins.LocalNotifications) return;
    const LN = cap.Plugins.LocalNotifications;
    try {
      const pend = await LN.getPending();
      if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      const list = []; let n = 1;
      S.items.forEach(it => {
        if (!it.time || !it.date || it.enabled === false || (it.type === 'kazi' && it.repeat === 'none' && it.done)) return;
        const [hour, minute] = it.time.split(':').map(Number);
        const base = { title: ICON[it.type] + ' ' + it.title, body: it.note || TYPE_NAME[it.type], channelId: it.type === 'alarm' ? 'ku-alarm' : 'ku-reminder', extra: { id: it.id } };
        const s = parseYmd(it.date);
        const push = schedule => list.push(Object.assign({ id: n++, schedule: Object.assign({ allowWhileIdle: true }, schedule) }, base));
        const pre = +it.pre || 0;
        if (pre) {
          const pb = { title: '🔔 Baada ya dakika ' + pre, body: it.title, channelId: 'ku-reminder', extra: { id: it.id, pre: 1 } };
          const pp = schedule => list.push(Object.assign({ id: n++, schedule: Object.assign({ allowWhileIdle: true }, schedule) }, pb));
          let mm = hour * 60 + minute - pre, back = 0; if (mm < 0) { mm += 1440; back = 1; }
          const ph = Math.floor(mm / 60), pm = mm % 60;
          if (!it.repeat || it.repeat === 'none') { const at = new Date(s); at.setHours(hour, minute - pre, 0, 0); if (at > new Date()) pp({ at }); }
          else if (it.repeat === 'daily') pp({ on: { hour: ph, minute: pm } });
          else if (it.repeat === 'weekdays') [2, 3, 4, 5, 6].forEach(w => pp({ on: { weekday: back ? (w + 5) % 7 + 1 : w, hour: ph, minute: pm } }));
          else if (it.repeat === 'weekly') { const w = s.getDay() + 1; pp({ on: { weekday: back ? (w + 5) % 7 + 1 : w, hour: ph, minute: pm } }); }
          else if (it.repeat === 'monthly' && !(back && s.getDate() === 1)) pp({ on: { day: s.getDate() - back, hour: ph, minute: pm } });
        }
        if (!it.repeat || it.repeat === 'none') { const at = new Date(s); at.setHours(hour, minute, 0, 0); if (at > new Date()) push({ at }); }
        else if (it.repeat === 'daily') push({ on: { hour, minute } });
        else if (it.repeat === 'weekdays') [2, 3, 4, 5, 6].forEach(weekday => push({ on: { weekday, hour, minute } }));
        else if (it.repeat === 'weekly') push({ on: { weekday: s.getDay() + 1, hour, minute } });
        else if (it.repeat === 'monthly') push({ on: { day: s.getDate(), hour, minute } });
      });
      if (list.length) await LN.schedule({ notifications: list.slice(0, 60) });
    } catch (e) { console.warn('LocalNotifications', e); }
  }
  async function initNative() {
    if (!cap) return;
    const LN = cap.Plugins.LocalNotifications;
    if (LN) {
      try {
        await LN.createChannel({ id: 'ku-alarm', name: 'Alarm', importance: 5, vibration: true, visibility: 1 });
        await LN.createChannel({ id: 'ku-reminder', name: 'Vikumbusho', importance: 4, vibration: true });
        const p = await LN.checkPermissions(); if (p.display !== 'granted') await LN.requestPermissions();
      } catch (e) {}
      syncNative();
    }
    const SB = cap.Plugins.StatusBar; if (SB) { try { SB.setOverlaysWebView({ overlay: true }); SB.setStyle({ style: 'DARK' }); } catch (e) {} }
  }

  /* ---------- Picha za mandhari (hubadilika kwa "slot": kila dakika 30 kwa chaguo-msingi) ---------- */
  let photos = [], slideTimer = null, useA = true, upUrls = [], shownKey = '', skip = 0;
  function builtinList() {
    const real = (window.KU_PARKS || []).map(p => ({ url: 'img/parks/' + p.f + '.jpg', title: p.park, area: p.area, by: p.by, src: 'Unsplash' }));
    const art = (window.KU_SCENES || []).map(p => ({ url: p.url, title: p.park, area: p.area, art: true }));
    const out = []; let i = 0, j = 0;
    while (i < real.length || j < art.length) { if (i < real.length) out.push(real[i++]); if (j < art.length) out.push(art[j++]); }
    return out;
  }
  async function loadPhotos() {
    const st = S.settings; let list = [];
    if (st.photoSrc === 'folder' && desk && st.folder) { const r = await desk.listFolder(st.folder); list = (r.files || []).map(u => ({ url: u, title: '' })); }
    else if (st.photoSrc === 'uploads') { upUrls.forEach(u => URL.revokeObjectURL(u)); const all = await idb.all(); upUrls = all.map(p => URL.createObjectURL(p.blob)); list = upUrls.map(u => ({ url: u, title: '' })); }
    else if (st.photoSrc === 'urls') list = (st.urls || []).map(u => ({ url: u, title: '' }));
    if (!list.length) list = builtinList();
    photos = list; shownKey = ''; skip = 0; nextSlide();
  }
  const slotMs = () => Math.max(10, +S.settings.slideSec || 1800) * 1000;
  function nextSlide() {
    clearTimeout(slideTimer);
    if (!photos.length) return;
    const ms = slotMs(), slot = Math.floor(Date.now() / ms);
    slideTimer = setTimeout(() => { skip = 0; nextSlide(); }, ms - (Date.now() % ms) + 400);
    const idx = (slot + skip) % photos.length, p = photos[idx], key = slot + ':' + idx + ':' + p.url.slice(-40);
    if (key === shownKey) return;
    const img = new Image();
    img.onload = () => {
      shownKey = key;
      const show = useA ? $('#slideA') : $('#slideB'), hide = useA ? $('#slideB') : $('#slideA');
      show.style.backgroundImage = `url("${p.url.replace(/"/g, '%22')}")`;
      show.classList.remove('show', 'alt'); void show.offsetWidth;
      if (idx % 2) show.classList.add('alt');
      show.classList.add('show'); hide.classList.remove('show');
      useA = !useA;
      document.body.classList.toggle('real-photo', !p.art);
      setBadge(p);
      maybeWallpaper(p, slot + ':' + idx);
    };
    img.onerror = () => { if (skip < photos.length) { skip++; nextSlide(); } };
    img.src = p.url;
  }
  function setBadge(p) {
    const loc = p.title ? `<i>📍</i><b>${esc(p.title)}</b>${p.area ? `<span>${esc(p.area)}</span>` : ''}` : '';
    const credit = p.by ? `Picha: ${esc(p.by)} · ${esc(p.src || '')}` : (p.art ? 'Mchoro hai · Kalenda ya Uhamiaji' : '');
    ['#photoLoc', '#svLoc'].forEach(sel => { const el = $(sel); if (!el) return; el.classList.remove('in'); void el.offsetWidth; el.innerHTML = loc ? `<div class="pin">${loc}</div><small>${credit}</small>` : ''; if (loc) el.classList.add('in'); });
    $('#photoCap').textContent = ''; $('#svCap').textContent = p.title ? p.title : '';
  }

  /* ---------- Wallpaper ya kompyuta / simu ---------- */
  function renderWallpaper(p) {
    return new Promise(res => {
      const portrait = !!cap, W = portrait ? 1440 : 2560, H = portrait ? 3120 : 1440;
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
          const iw = img.naturalWidth || W, ih = img.naturalHeight || H, k = Math.max(W / iw, H / ih);
          g.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
          if (p.title) {
            const f = Math.round(W * (portrait ? .03 : .0125)), x = Math.round(W * .03), y = Math.round(H - (portrait ? H * .2 : H * .11));
            const t1 = '📍 ' + p.title, t2 = (p.area || '') + (p.by ? '  ·  Picha: ' + p.by : '');
            g.font = `700 ${f}px Outfit, sans-serif`; const w1 = g.measureText(t1).width;
            g.font = `400 ${Math.round(f * .7)}px Poppins, sans-serif`; const w2 = g.measureText(t2).width;
            const bw = Math.max(w1, w2) + f * 1.6, bh = f * 2.9;
            g.fillStyle = 'rgba(8,16,40,.42)'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
            g.beginPath(); if (g.roundRect) g.roundRect(x, y, bw, bh, bh / 2.4); else g.rect(x, y, bw, bh); g.fill(); g.stroke();
            g.fillStyle = '#fff'; g.font = `700 ${f}px Outfit, sans-serif`; g.fillText(t1, x + f * .8, y + f * 1.3);
            g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `400 ${Math.round(f * .7)}px Poppins, sans-serif`; g.fillText(t2, x + f * .8, y + f * 2.3);
          }
          res(c.toDataURL('image/jpeg', .9));
        } catch (e) { res(null); }
      };
      img.onerror = () => res(null); img.src = p.url;
    });
  }
  let wpBusy = false;
  async function maybeWallpaper(p, key, force) {
    if (!S.settings.wallpaper || wpBusy || dream || (desk && desk.isSaver)) return;
    if (!force && (S.lastWp === key || cap)) return;   // Android: WallpaperWorker hubadilisha yenyewe kila dakika 30
    const can = (desk && desk.setWallpaper) || (cap && cap.Plugins.KuSaver);
    if (!can) return;
    wpBusy = true;
    try {
      const data = await renderWallpaper(p);
      if (!data) return;
      if (desk) await desk.setWallpaper(data);
      else await cap.Plugins.KuSaver.setWallpaper({ data: data.split(',')[1] });
      S.lastWp = key; save();
      if (force) toast('Wallpaper imewekwa ✓ ' + (p.title || ''));
    } catch (e) { if (force) toast('Imeshindikana kuweka wallpaper'); }
    finally { wpBusy = false; }
  }
  const currentPhoto = () => { if (!photos.length) return null; const slot = Math.floor(Date.now() / slotMs()), i = (slot + skip) % photos.length; return { p: photos[i], key: slot + ':' + i }; };

  /* ---------- Saa (tick) ---------- */
  let lastMinute = -1;
  function tick() {
    const now = new Date(), f = fmtTime(now), sec = S.settings.showSec ? pad(now.getSeconds()) : '';
    $('#hTime').textContent = f.t; $('#hSec').textContent = sec; $('#hAmPm').textContent = f.ap;
    $('#svTime').textContent = f.t; $('#svSec').textContent = sec; $('#svAmPm').textContent = f.ap;
    if (now.getMinutes() !== lastMinute) {
      lastMinute = now.getMinutes();
      const g = greeting(now.getHours()), ds = fmtDate(now);
      const nm = ownerName(); $('#hGreet').textContent = g + (nm ? ', ' + nm : '') + '!'; $('#svGreet').textContent = g + (nm ? ', ' + nm : '');
      $('#hDate').textContent = ds; $('#svDate').textContent = ds;
      const h = holOf(now); $('#hHol').textContent = h ? '🇹🇿 ' + h : '';
      if (now.getHours() === 0 && now.getMinutes() === 0) render();
      renderNext();
    }
    checkDue(now.getTime());
    checkIdle(now.getTime());
  }

  /* ---------- Nyumbani ---------- */
  function itemRow(it, ds, opts = {}) {
    const done = isDone(it, ds);
    const meta = [opts.showDate && it.date ? fmtDate(parseYmd(it.date)).split(',')[1] : '', REP_NAME[it.repeat] || '', it.note || ''].filter(Boolean).join(' · ');
    const right = it.type === 'kazi' ? `<span class="chk" data-act="done">${done ? '✓' : ''}</span>` : `<span class="tog ${it.enabled === false ? '' : 'on'}" data-act="tog"></span>`;
    return `<li class="it ${done ? 'done' : ''} pri${it.pri || 0}" data-id="${it.id}" data-ds="${ds}">
      <span class="tm">${it.time ? esc(fmtHM(it.time)) : '—'}</span>
      <span class="ty ${it.type}">${ICON[it.type]}</span>
      <span class="tx"><b>${esc(it.title)}</b>${meta ? `<span>${esc(meta)}</span>` : ''}</span>${right}</li>`;
  }
  function renderHome() {
    const now = new Date(), today = ymd(now);
    let rows = itemsOn(today).map(it => itemRow(it, today));
    const late = S.items.filter(it => it.type === 'kazi' && (!it.repeat || it.repeat === 'none') && it.date && it.date < today && !it.done);
    rows = rows.concat(late.map(it => itemRow(it, it.date, { showDate: true }).replace('<span class="tm">', '<span class="tm" style="color:#ff9b9b">')));
    $('#hAgenda').innerHTML = rows.join('') || '<li class="empty">Hakuna ratiba leo. Furahia siku yako! ☀️</li>';
    // wiki
    const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    let w = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i); const ds = ymd(d);
      w += `<div class="wd ${ds === today ? 'today' : ''}" data-ds="${ds}" title="${esc(holOf(d))}"><span>${D.daysShort[d.getDay()]}</span><b>${d.getDate()}</b><i class="${itemsOn(ds).length || holOf(d) ? 'has' : ''}"></i></div>`;
    }
    $('#hWeek').innerHTML = w;
    const tip = D.tips[dayOfYear(now) % D.tips.length];
    $('#hTip').innerHTML = `<div class="emo">${tip.icon}</div><div class="kick">💡 TIP YA LEO</div><h4>${esc(tip.t)}</h4><p>${esc(tip.d)}</p>`;
    rotateJirani();
  }
  let jIdx = Math.floor(Math.random() * D.jirani.length);
  function rotateJirani() {
    const j = D.jirani[jIdx % D.jirani.length];
    const el = $('#hJirani'); el.classList.remove('fade-in'); void el.offsetWidth; el.classList.add('fade-in');
    el.innerHTML = `<div class="kick">🏘️ MJUE JIRANI YAKO</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p>`;
  }
  setInterval(() => { jIdx++; rotateJirani(); }, 25000);

  /* ---------- Kalenda ---------- */
  let calY, calM, selDs = ymd(new Date());
  { const n = new Date(); calY = n.getFullYear(); calM = n.getMonth(); }
  function renderCal() {
    $('#calTitle').textContent = `${D.months[calM]} ${calY}`;
    $('#calDow').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i => `<div>${D.daysShort[i].toUpperCase()}</div>`).join('');
    const first = new Date(calY, calM, 1), off = (first.getDay() + 6) % 7, today = ymd(new Date());
    let h = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(calY, calM, 1 - off + i), ds = ymd(d), hol = holOf(d), its = itemsOn(ds);
      const types = [...new Set(its.map(x => x.type))];
      h += `<div class="cd ${d.getMonth() !== calM ? 'out' : ''} ${ds === today ? 'today' : ''} ${ds === selDs ? 'sel' : ''} ${d.getDay() === 0 ? 'sun' : ''} ${hol ? 'h' : ''}" data-ds="${ds}">
        <b>${d.getDate()}</b>${hol ? `<span class="hn">${esc(hol)}</span>` : ''}<div class="dots">${types.map(t => `<i class="dot ${t}"></i>`).join('')}</div></div>`;
      if (i === 34 && new Date(calY, calM, 1 - off + 35).getMonth() !== calM) break;
    }
    $('#calGrid').innerHTML = h;
    renderDay();
  }
  function renderDay() {
    const d = parseYmd(selDs);
    $('#dayTitle').textContent = fmtDate(d);
    const hol = holOf(d); $('#dayHol').textContent = hol ? '🇹🇿 ' + hol : '';
    $('#dayList').innerHTML = itemsOn(selDs).map(it => itemRow(it, selDs)).join('') || '<li class="empty">Hakuna kitu siku hii.</li>';
  }
  $('#calPrev').onclick = () => { if (--calM < 0) { calM = 11; calY--; } renderCal(); };
  $('#calNext').onclick = () => { if (++calM > 11) { calM = 0; calY++; } renderCal(); };
  $('#calToday').onclick = () => { const n = new Date(); calY = n.getFullYear(); calM = n.getMonth(); selDs = ymd(n); renderCal(); };
  $('#calGrid').onclick = e => { const c = e.target.closest('.cd'); if (!c) return; selDs = c.dataset.ds; const d = parseYmd(selDs); if (d.getMonth() !== calM) { calM = d.getMonth(); calY = d.getFullYear(); } renderCal(); };
  $('#dayAdd').onclick = () => openForm(null, 'kazi', selDs);

  /* ---------- Orodha ya kazi ---------- */
  let taskFilter = 'all';
  function renderTasks() {
    const today = ymd(new Date());
    let its = S.items.slice();
    const doneOf = it => it.type === 'kazi' && (!it.repeat || it.repeat === 'none') && it.done;
    if (taskFilter === 'done') its = its.filter(doneOf);
    else { its = its.filter(it => !doneOf(it)); if (taskFilter !== 'all') its = its.filter(it => it.type === taskFilter); }
    const key = it => { const n = nextOccurrence(it, new Date()); return n || (it.date ? parseYmd(it.date).getTime() : 9e15); };
    its.sort((a, b) => key(a) - key(b));
    const groups = { 'LEO': [], 'IJAYO': [], 'ZINAZOJIRUDIA': [], 'BILA TAREHE': [], 'ZILIZOPITA': [], 'ZILIZOKAMILIKA': [] };
    its.forEach(it => {
      if (taskFilter === 'done') return groups['ZILIZOKAMILIKA'].push(it);
      if (!it.date) return groups['BILA TAREHE'].push(it);
      if (it.repeat && it.repeat !== 'none') return groups['ZINAZOJIRUDIA'].push(it);
      if (it.date === today) groups['LEO'].push(it); else if (it.date > today) groups['IJAYO'].push(it); else groups['ZILIZOPITA'].push(it);
    });
    let h = '';
    Object.entries(groups).forEach(([g, list]) => { if (list.length) h += `<li class="grp">${g}</li>` + list.map(it => itemRow(it, it.repeat && it.repeat !== 'none' ? today : (it.date || today), { showDate: true })).join(''); });
    $('#taskList').innerHTML = h || '<li class="empty">Hakuna kitu hapa bado. Bonyeza "+ Kazi" kuanza.</li>';
  }
  $('#taskTabs').onclick = e => { const b = e.target.closest('.tab'); if (!b) return; $$('.tab', $('#taskTabs')).forEach(x => x.classList.toggle('on', x === b)); taskFilter = b.dataset.f; renderTasks(); };

  /* Bonyeza kwenye kipengele chochote cha orodha */
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'); if (add) return openForm(null, add.dataset.add);
    const wd = e.target.closest('.wd'); if (wd) { selDs = wd.dataset.ds; const d = parseYmd(selDs); calY = d.getFullYear(); calM = d.getMonth(); return go('cal'); }
    const li = e.target.closest('.it'); if (!li) return;
    const it = S.items.find(x => x.id === li.dataset.id); if (!it) return;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'done') {
      if (it.repeat && it.repeat !== 'none') { it.doneDates = it.doneDates || {}; const ds = li.dataset.ds; if (it.doneDates[ds]) delete it.doneDates[ds]; else it.doneDates[ds] = 1; }
      else it.done = !it.done;
      if (isDone(it, li.dataset.ds)) chime();
      save(); render();
    } else if (act === 'tog') { it.enabled = it.enabled === false; it.editedAt = Date.now(); save(); render(); toast(it.enabled ? 'Imewashwa' : 'Imezimwa'); }
    else openForm(it);
  });

  /* ---------- Fomu ---------- */
  let editing = null, fType = 'kazi';
  function setType(t) { fType = t; $$('#typeSel button').forEach(b => b.classList.toggle('on', b.dataset.v === t)); $('#fTime').required = t !== 'kazi'; }
  function openForm(it, type = 'kazi', ds) {
    editing = it;
    $('#formTitle').textContent = it ? 'Hariri' : 'Ongeza';
    setType(it ? it.type : type);
    $('#fTitle').value = it ? it.title : '';
    $('#fNote').value = it ? it.note || '' : '';
    $('#fDate').value = it ? it.date || '' : (ds || ymd(new Date()));
    const n = new Date(Date.now() + 3600e3);
    $('#fTime').value = it ? it.time || '' : (type === 'kazi' ? '' : `${pad(n.getHours())}:00`);
    $('#fRepeat').value = it ? it.repeat || 'none' : (type === 'alarm' ? 'daily' : 'none');
    $('#fPri').value = it ? it.pri || 0 : 0;
    $('#fPre').value = it ? it.pre || 0 : (type === 'kikumbusho' ? 15 : 0);
    $('#fDelete').style.visibility = it ? 'visible' : 'hidden';
    $('#modal').hidden = false; setTimeout(() => $('#fTitle').focus(), 50);
    if (!cap && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  }
  $('#typeSel').onclick = e => { const b = e.target.closest('button'); if (b) setType(b.dataset.v); };
  $('#fCancel').onclick = () => { $('#modal').hidden = true; };
  $('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').hidden = true; };
  $('#fDelete').onclick = () => { if (!editing) return; if (!confirm('Futa "' + editing.title + '"?')) return; S.items = S.items.filter(x => x !== editing); save(); $('#modal').hidden = true; render(); toast('Imefutwa'); };
  $('#itemForm').onsubmit = e => {
    e.preventDefault();
    const o = editing || { id: uid(), createdAt: Date.now() };
    Object.assign(o, { type: fType, title: $('#fTitle').value.trim(), note: $('#fNote').value.trim(), date: $('#fDate').value || (fType === 'kazi' ? '' : ymd(new Date())), time: $('#fTime').value, repeat: $('#fRepeat').value, pri: +$('#fPri').value, pre: +$('#fPre').value, editedAt: Date.now() }); delete o.preFor;
    if (!o.date && o.repeat !== 'none') o.date = ymd(new Date());
    delete o.lastFired; delete o.snoozeUntil;
    if (!editing) S.items.push(o);
    save(); $('#modal').hidden = true; render();
    const nx = nextOccurrence(o, new Date());
    toast(nx ? `Imehifadhiwa · ${fmtDate(new Date(nx)).split(',')[0]} saa ${fmtHM(o.time)}` : 'Imehifadhiwa');
  };

  /* ---------- Elimu ---------- */
  function renderLearn() {
    $('#jiraniGrid').innerHTML = D.jirani.map((j, i) => `<div class="jc"><div class="n">${pad(i + 1)}</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p></div>`).join('');
    const q = ($('#tipSearch').value || '').toLowerCase();
    $('#tipGrid').innerHTML = D.tips.filter(t => !q || (t.t + ' ' + t.d).toLowerCase().includes(q)).map(t => `<div class="tc"><div class="e">${t.icon}</div><h4>${esc(t.t)}</h4><p>${esc(t.d)}</p></div>`).join('') || '<p class="hint">Hakuna tip inayolingana.</p>';
  }
  $('#tipSearch').oninput = renderLearn;
  let qz = { i: 0, score: 0, answered: false };
  function renderQuiz() {
    const el = $('#quiz');
    if (qz.i >= D.quiz.length) {
      const pct = Math.round(qz.score / D.quiz.length * 100);
      el.innerHTML = `<h3>🎉 Umemaliza!</h3><p class="q">Alama zako: ${qz.score}/${D.quiz.length} (${pct}%)</p><p class="hint">${pct >= 80 ? 'Hongera! Wewe ni balozi wa elimu ya uhamiaji.' : 'Vizuri! Soma tips hapo juu kisha jaribu tena.'}</p><br><button class="btn gold" id="qzAgain">Jaribu tena</button>`;
      $('#qzAgain').onclick = () => { qz = { i: 0, score: 0, answered: false }; renderQuiz(); };
      return;
    }
    const Q = D.quiz[qz.i];
    el.innerHTML = `<h3>🧠 Jaribu Ujuzi Wako</h3><div class="qn">SWALI ${qz.i + 1} KATI YA ${D.quiz.length}</div><div class="q">${esc(Q.q)}</div>
      <div class="opts">${Q.a.map((a, i) => `<button class="op" data-i="${i}">${esc(a)}</button>`).join('')}</div><div class="bar"><i style="width:${qz.i / D.quiz.length * 100}%"></i></div>`;
    $$('.op', el).forEach(b => b.onclick = () => {
      if (qz.answered) return; qz.answered = true;
      const ok = +b.dataset.i === Q.c; if (ok) { qz.score++; chime(); }
      b.classList.add(ok ? 'ok' : 'no'); $$('.op', el)[Q.c].classList.add('ok');
      setTimeout(() => { qz.i++; qz.answered = false; renderQuiz(); }, 1300);
    });
  }

  /* ---------- Skrini nzima / screen saver ---------- */
  let saverStart = 0, cardIdx = 0, cardTimer = null, lastInput = Date.now(), lastXY = null;
  function renderNext() {
    const now = new Date(); let best = null;
    S.items.forEach(it => { if (it.type === 'kazi' && !it.time) return; const n = nextOccurrence(it, now); if (n && (!best || n < best.n)) best = { n, it }; });
    if (best && best.n - now < 36 * 3600e3) {
      const d = new Date(best.n), when = ymd(d) === ymd(now) ? 'Leo' : 'Kesho';
      $('#svNext').innerHTML = `<i>${when} ${esc(fmtHM(best.it.time))}</i> ${ICON[best.it.type]} ${esc(best.it.title)}`;
    } else $('#svNext').innerHTML = '';
  }
  function saverCard() {
    const el = $('#svCard'); el.style.opacity = 0;
    setTimeout(() => {
      const k = cardIdx++ % 3;
      if (k === 1) { const j = D.jirani[(cardIdx >> 1) % D.jirani.length]; el.innerHTML = `<div class="kick">🏘️ MJUE JIRANI YAKO</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p>`; }
      else { const t = D.tips[(dayOfYear(new Date()) + cardIdx) % D.tips.length]; el.innerHTML = `<span class="emo">${t.icon}</span><div class="kick">💡 JE, WAJUA?</div><h4>${esc(t.t)}</h4><p>${esc(t.d)}</p>`; }
      el.style.opacity = 1;
    }, 700);
  }
  function enterSaver() {
    if (document.body.classList.contains('saving')) return;
    saverStart = Date.now(); lastXY = null;
    document.body.classList.add('saving');
    renderNext(); saverCard(); clearInterval(cardTimer); cardTimer = setInterval(saverCard, 16000);
    if (!desk?.isSaver) { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {}); }
    if (desk && !desk.isSaver) desk.setFullScreen(true);
    if (cap && S.settings.keepAwake && cap.Plugins.KeepAwake) cap.Plugins.KeepAwake.keepAwake().catch(() => {});
  }
  function exitSaver() {
    if (!document.body.classList.contains('saving')) return;
    if (desk?.isSaver) return desk.quit();
    if (dream) return;
    document.body.classList.remove('saving'); clearInterval(cardTimer); lastInput = Date.now();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (desk) desk.setFullScreen(false);
    if (cap && cap.Plugins.KeepAwake) cap.Plugins.KeepAwake.allowSleep().catch(() => {});
  }
  function onInput(e) {
    lastInput = Date.now();
    if (!document.body.classList.contains('saving') || Date.now() - saverStart < 1200) return;
    if (e.type === 'mousemove' || e.type === 'pointermove') {
      if (!lastXY) { lastXY = [e.screenX, e.screenY]; return; }
      if (Math.abs(e.screenX - lastXY[0]) + Math.abs(e.screenY - lastXY[1]) < 12) return;
    }
    exitSaver();
  }
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach(t => window.addEventListener(t, onInput, { passive: true }));
  function checkIdle(now) {
    const m = +S.settings.idleMin;
    if (m > 0 && now - lastInput > m * 60000 && $('#modal').hidden && $('#ring').hidden && $('#nameDlg').hidden) enterSaver();
  }
  $('#openSaver').onclick = () => setTimeout(enterSaver, 50);
  $('#heroSaver').onclick = () => setTimeout(enterSaver, 50);
  const openChat = () => { if (window.HamaHama) window.HamaHama.open(); else toast('Mr. HamaHama anaandaa majibu, jaribu tena'); };
  $('#openChat').onclick = openChat; $('#heroChat').onclick = openChat;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#modal').hidden = true; } if (e.key === 'F11' && !desk) { e.preventDefault(); enterSaver(); } });

  /* ---------- Mipangilio ---------- */
  function renderSettings() {
    const st = S.settings;
    $$('#photoSrc button').forEach(b => b.classList.toggle('on', b.dataset.v === st.photoSrc));
    $$('.src-panel').forEach(p => p.classList.toggle('on', p.dataset.p === st.photoSrc));
    $('#slideSec').value = st.slideSec; $('#ownerName').value = st.name || ''; $('#wallAuto').checked = !!st.wallpaper; $('#h24').checked = st.h24; $('#showSec').checked = st.showSec; $('#idleMin').value = st.idleMin;
    $('#keepAwake').checked = st.keepAwake; $('#autoStart').checked = st.autoStart;
    $$('#soundSel button').forEach(b => b.classList.toggle('on', b.dataset.v === st.sound));
    $('#urlList').value = (st.urls || []).join('\n');
    $('#folderInfo').textContent = st.folder ? st.folder : 'Hakuna folda iliyochaguliwa';
    $('#logoPrev').src = st.logo || ''; $('#svLogo').src = st.logo || 'img/uhamiaji-logo.png'; $('#brandLogo').src = st.logo || 'img/uhamiaji-logo.png';
    idb.all().then(all => { $('#thumbs').innerHTML = all.slice(0, 40).map(p => `<div style="background-image:url(${URL.createObjectURL(p.blob)})"></div>`).join(''); });
  }
  $('#photoSrc').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.photoSrc = b.dataset.v; save(); renderSettings(); loadPhotos(); };
  $('#slideSec').onchange = e => { S.settings.slideSec = +e.target.value; save(); shownKey = ''; nextSlide(); };
  const setName = v => { S.settings.name = String(v || '').trim().slice(0, 40); S.nameAsked = 1; save(); lastMinute = -1; tick(); };
  $('#ownerName').onchange = e => { setName(e.target.value); toast(S.settings.name ? `Karibu, ${ownerName()}! ✓` : 'Jina limeondolewa'); };
  const syncAutoWp = () => { const P = cap?.Plugins.KuSaver; if (!P || !P.setAutoWallpaper) return; P.setAutoWallpaper({ on: !!S.settings.wallpaper, items: (window.KU_PARKS || []).map(p => ({ f: p.f, t: p.park, a: p.area, by: p.by })) }).catch(() => {}); };
  if (cap) setTimeout(syncAutoWp, 1500);
  $('#wallAuto').onchange = e => { S.settings.wallpaper = e.target.checked; save(); syncAutoWp(); if (e.target.checked) { const c = currentPhoto(); if (c) maybeWallpaper(c.p, c.key, true); } };
  $('#wallNow').onclick = () => { const c = currentPhoto(); if (!c) return; const was = S.settings.wallpaper; S.settings.wallpaper = true; maybeWallpaper(c.p, c.key, true).then(() => { S.settings.wallpaper = was; save(); }); };
  $('#nameForm').onsubmit = e => { e.preventDefault(); setName($('#nameIn').value); $('#nameDlg').hidden = true; renderSettings(); if (S.settings.name) toast(`Karibu, ${ownerName()}! 🇹🇿`); };
  $('#nameSkip').onclick = () => { S.nameAsked = 1; save(); $('#nameDlg').hidden = true; };
  $('#h24').onchange = e => { S.settings.h24 = e.target.checked; save(); lastMinute = -1; render(); };
  $('#showSec').onchange = e => { S.settings.showSec = e.target.checked; save(); };
  $('#idleMin').onchange = e => { S.settings.idleMin = +e.target.value; save(); };
  $('#keepAwake').onchange = e => { S.settings.keepAwake = e.target.checked; save(); };
  $('#autoStart').onchange = e => { S.settings.autoStart = e.target.checked; save(); desk && desk.setAutoStart(e.target.checked); };
  $('#soundSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.sound = b.dataset.v; save(); renderSettings(); playOnce(b.dataset.v); };
  $('#testSound').onclick = () => playOnce(S.settings.sound);
  $('#saveUrls').onclick = () => { S.settings.urls = $('#urlList').value.split(/\s+/).map(s => s.trim()).filter(s => /^(https?:|file:|data:)/.test(s)); save(); toast(`Viungo ${S.settings.urls.length} vimehifadhiwa`); loadPhotos(); };
  $('#pickFolder').onclick = async () => { if (!desk) return; const r = await desk.pickFolder(); if (!r) return; S.settings.folder = r.folder; S.settings.photoSrc = 'folder'; save(); renderSettings(); toast(`Picha ${r.files.length} zimepatikana`); loadPhotos(); };
  $('#dreamSet').onclick = () => { const p = cap?.Plugins.KuSaver; if (p) p.openDreamSettings().catch(() => toast('Fungua Settings > Display > Screen saver')); };
  $('#winSaver').onclick = () => desk && desk.openScreensaverSettings();
  $('#askNotif').onclick = async () => { if (cap?.Plugins.LocalNotifications) { const r = await cap.Plugins.LocalNotifications.requestPermissions(); toast(r.display === 'granted' ? 'Taarifa zimeruhusiwa ✓' : 'Taarifa hazijaruhusiwa'); syncNative(); } };

  function shrink(file, max, type = 'image/jpeg', q = .86) {
    return new Promise(res => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(b => res({ blob: b, url: type === 'image/png' ? c.toDataURL('image/png') : null }), type, q);
      };
      img.onerror = () => res(null); img.src = u;
    });
  }
  $('#upFiles').onchange = async e => {
    const files = [...e.target.files]; let n = 0;
    for (const f of files) { const r = await shrink(f, 2400); if (r && r.blob) { await idb.put({ id: uid(), blob: r.blob }); n++; } }
    e.target.value = ''; S.settings.photoSrc = 'uploads'; save(); renderSettings(); loadPhotos(); toast(`Picha ${n} zimeongezwa`);
  };
  $('#clearUploads').onclick = async () => { if (!confirm('Futa picha zote ulizopakia?')) return; await idb.clear(); renderSettings(); loadPhotos(); };
  $('#logoFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = await shrink(f, 320, 'image/png'); if (r) { S.settings.logo = r.url; save(); renderSettings(); toast('Nembo imewekwa'); } e.target.value = ''; };
  $('#logoClear').onclick = () => { S.settings.logo = ''; save(); renderSettings(); };
  $('#exportData').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kalenda-uhamiaji-${ymd(new Date())}.json`; a.click();
  };
  $('#importData').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const o = JSON.parse(await f.text()); if (!Array.isArray(o.items)) throw 0; S = { items: o.items, settings: Object.assign({}, defaults.settings, o.settings) }; save(); render(); renderSettings(); loadPhotos(); toast('Data imerudishwa ✓'); }
    catch (err) { toast('Faili si sahihi'); }
    e.target.value = '';
  };

  /* ---------- Urambazaji ---------- */
  let view = 'home';
  function go(v) {
    view = v;
    $$('.nav[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    render();
  }
  $$('.nav[data-view]').forEach(b => b.onclick = () => go(b.dataset.view));
  function render() {
    renderHome();
    if (view === 'cal') renderCal();
    if (view === 'tasks') renderTasks();
    if (view === 'learn') { renderLearn(); }
    renderNext();
  }

  /* ---------- Kuanza ---------- */
  renderLearn(); renderQuiz(); renderSettings(); render(); tick(); loadPhotos();
  if (!S.settings.name && !S.nameAsked && !dream && !(desk && desk.isSaver)) setTimeout(() => { $('#nameDlg').hidden = false; $('#nameIn').focus(); }, 900);
  setInterval(tick, 1000);
  initNative();
  if (desk) {
    if (!desk.isSaver) { desk.saveSnapshot(JSON.stringify(S)); desk.setAutoStart(S.settings.autoStart); }
    desk.onAction && desk.onAction(a => { if (a === 'saver') enterSaver(); else if (a.startsWith('view:')) go(a.slice(5)); });
    if (desk.isSaver) { document.body.classList.add('is-saver'); enterSaver(); }
  }
  if (dream) { document.body.classList.add('is-saver', 'is-dream'); enterSaver(); }
  if (cap && cap.Plugins.App) cap.Plugins.App.addListener('backButton', () => { if (!$('#nameDlg').hidden) $('#nameDlg').hidden = true; else if (!$('#modal').hidden) $('#modal').hidden = true; else if (document.body.classList.contains('saving')) exitSaver(); else if (view !== 'home') go('home'); else cap.Plugins.App.exitApp(); });
  window.__ku = { S, enterSaver, exitSaver, go, fire, photos: () => photos };
})();
