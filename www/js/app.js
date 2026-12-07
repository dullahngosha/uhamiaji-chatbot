/* Kalenda ya Mjue Jirani Yako: mantiki kuu ya app (web, Windows/Electron, Android/Capacitor). */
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
  const wall = /[?&]wall=1/.test(location.search) || !!(window.kuDesk && window.kuDesk.isWall); // wallpaper inayosonga (Windows)
  if (wall) document.body.classList.add('is-wall');
  if (desk) document.body.classList.add('is-desk');
  if (cap) document.body.classList.add('is-and');

  /* ---------- Hifadhi ---------- */
  const KEY = 'ku.v1';
  const defaults = {
    items: [],
    settings: { name: '', wallpaper: false, photoSrc: 'builtin', slideSec: 1800, pin: '', h24: true, showSec: true, idleMin: 2, svWait: 5, wpWhich: 'both', wpLive: true, sound: 'kengele', urls: [], folder: '', logo: '', keepAwake: true, autoStart: true }
  };
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (desk && desk.isSaver) { try { S = JSON.parse(desk.snapshot()) || S; } catch (e) {} }
  if (!S) {
    S = structuredClone(defaults);
    const t = new Date(); t.setDate(t.getDate() + 1);
    S.items.push({ id: uid(), type: 'kazi', title: 'Karibu. Gusa hapa kuhariri kazi hii', note: 'Ongeza kazi, vikumbusho na alarm zako.', date: ymd(new Date()), time: '', repeat: 'none', pri: 0, createdAt: Date.now() });
    S.items.push({ id: uid(), type: 'kikumbusho', title: 'Kuhakiki tarehe ya mwisho ya pasipoti', note: '', date: ymd(t), time: '09:00', repeat: 'none', pri: 1, createdAt: Date.now() });
  }
  S.settings = Object.assign({}, defaults.settings, S.settings);
  if (!S.v2) { S.v2 = 1; if (!+S.settings.idleMin) S.settings.idleMin = 2; } // toleo 1.1: screen saver ya kujiwasha
  if (!S.v3) { S.v3 = 1; S.settings.slideSec = 1800; }                      // toleo 1.2: picha hubadilika kila dakika 30
  if (!S.settings.name && desk && desk.userName) { try { const u = desk.userName(); if (u) S.settings.name = u; } catch (e) {} }
  const ownerName = () => String(S.settings.name || '').trim().split(/\s+/).slice(0, 2).join(' ');
  const save = () => { if (dream || wall) return; const j = JSON.stringify(S); localStorage.setItem(KEY, j); if (desk && !desk.isSaver) desk.saveSnapshot(j); syncNative(); };

  /* IndexedDB kwa picha zilizopakiwa */
  const idb = {
    db: null,
    open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { const r = indexedDB.open('ku', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(this.db = r.result); r.onerror = rej; }); },
    async all() { const db = await this.open(); return new Promise(res => { const q = db.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); },
    async put(o) { const db = await this.open(); return new Promise(res => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').put(o); t.oncomplete = res; }); },
    async clear() { const db = await this.open(); return new Promise(res => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').clear(); t.oncomplete = res; }); }
  };

  /* ---------- Toasts: arifa nzuri ndani ya app ---------- */
  // Ikoni za mstari (stroke) badala ya emoji, ili arifa zionekane safi na sawa kwenye kila kifaa
  const P = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.4"/>', alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>', belloff: '<path d="M6 16V11a6 6 0 019.5-4.9M18 11v5l1.5 2H8"/><path d="M4 4l16 16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="15.5" cy="9.5" r="1.6"/><path d="M3.5 17l5-5 4 4 2.5-2.5 5.5 5"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>', trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0115 0"/>', folder: '<path d="M3 6.5A1.5 1.5 0 014.5 5H10l2 2.5h7.5A1.5 1.5 0 0121 9v9a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18z"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>', sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    refresh: '<path d="M20 11a8 8 0 00-14.3-4.6L4 8"/><path d="M4 4v4h4M4 13a8 8 0 0014.3 4.6L20 16"/><path d="M20 20v-4h-4"/>', pause: '<path d="M9 5v14M15 5v14"/>', phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', power: '<path d="M12 3.5v8"/><path d="M7 6.5a7.5 7.5 0 1010 0"/>',
    tag: '<path d="M3.5 12.5V4.5a1 1 0 011-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.4"/>', save: '<path d="M5 3.5h11l3.5 3.5v12.5a1 1 0 01-1 1h-13.5a1 1 0 01-1-1V4.5a1 1 0 011-1z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
    note: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5V8h4.5M9 12.5h6M9 16h6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || P.info}</svg>`;
  const EMO = { '✅': 'check', '🔕': 'belloff', '😴': 'clock', '🔔': 'bell', '⏰': 'bell', '🎉': 'check', '↩': 'undo', '🗑': 'trash', '📝': 'note', '🖼': 'image', '🖥': 'monitor', '👆': 'monitor', '⏱': 'clock', '🔄': 'refresh', '⏸': 'pause', '📱': 'phone', '👤': 'user', '👋': 'user', '👌': 'check', '✨': 'image', '🕕': 'clock', '💡': 'sun', '🚀': 'power', '🔊': 'sound', '▶': 'play', '🔗': 'link', '📁': 'folder', '🏷': 'tag', '💾': 'save', '📂': 'folder' };
  const TT = { ok: ['check', 'Imefanikiwa'], info: ['info', 'Taarifa'], warn: ['alert', 'Angalia'], err: ['x', 'Imeshindikana'], alarm: ['bell', 'Kikumbusho'] };
  function toast(msg, o) {
    o = o || {};
    const box = $('#toasts'); if (!box || (desk && desk.isSaver) || dream || wall) return;
    const type = o.type || (/imeshindikana|si sahihi|hazijaruhusiwa|haipatikani/i.test(msg) ? 'err' : 'ok');
    const ms = o.ms || (o.action ? 6500 : 3800);
    const el = document.createElement('div');
    el.className = 'tst t-' + type; el.setAttribute('role', type === 'err' ? 'alert' : 'status');
    el.innerHTML = `<div class="tst-ic">${svg(EMO[o.icon] || TT[type][0])}</div><div class="tst-b"><b>${esc(o.title || TT[type][1])}</b>${msg ? `<p>${esc(msg)}</p>` : ''}</div>${o.action ? `<button class="tst-act">${esc(o.action.label)}</button>` : ''}<button class="tst-x" aria-label="Funga">×</button><i class="tst-bar" style="animation-duration:${ms}ms"></i>`;
    const close = () => { if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 380); };
    el.querySelector('.tst-x').onclick = close;
    if (o.action) el.querySelector('.tst-act').onclick = () => { close(); o.action.fn(); };
    let left = ms, t0 = Date.now(), h = setTimeout(close, ms);
    el.onmouseenter = () => { clearTimeout(h); left -= Date.now() - t0; el.classList.add('hold'); };
    el.onmouseleave = () => { t0 = Date.now(); h = setTimeout(close, Math.max(800, left)); el.classList.remove('hold'); };
    box.prepend(el);
    [...box.children].slice(4).forEach(x => x.remove());
    return el;
  }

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
  const ICON = { kazi: '✔️', kikumbusho: '🔔', alarm: '⏰' }, ICS = { kazi: 'check', kikumbusho: 'bell', alarm: 'clock' };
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
    } else { chime(); toast(body, { type: 'alarm', title: title, icon: '✅' }); }
  }
  $('#ringStop').onclick = () => { const t = ringing && ringing.title; clearInterval(ringTimer); $('#ring').hidden = true; ringing = null; render(); toast(t || '', { title: 'Alarm imezimwa', icon: '🔕' }); };
  $$('#ring [data-snooze]').forEach(b => b.onclick = () => { const m = +b.dataset.snooze; if (ringing) { ringing.snoozeUntil = Date.now() + m * 60000; save(); toast(`${ringing.title} · itakumbusha saa ${fmtHM(pad(new Date(ringing.snoozeUntil).getHours()) + ':' + pad(new Date(ringing.snoozeUntil).getMinutes()))}`, { type: 'info', title: `Imeahirishwa dakika ${m}`, icon: '😴' }); } clearInterval(ringTimer); $('#ring').hidden = true; ringing = null; });
  function preNotify(it, mins) {
    const msg = `Baada ya dakika ${mins}: ${it.title}`;
    if (desk && desk.isSaver) return;
    if (!cap && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('Kumbusho la mapema', { body: msg }); } catch (e) {} }
    chime(); toast(it.title, { type: 'alarm', title: `Baada ya dakika ${mins}`, icon: '🔔', ms: 8000 });
  }

  function checkDue(now) {
    if (wall) return; // alarm zinalia kwenye app kuu tu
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
    syncWall();
    if (!cap || !cap.Plugins.LocalNotifications) return;
    const LN = cap.Plugins.LocalNotifications;
    try {
      const pend = await LN.getPending();
      if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      const list = []; let n = 1;
      S.items.forEach(it => {
        if (!it.time || !it.date || it.enabled === false || (it.type === 'kazi' && it.repeat === 'none' && it.done)) return;
        const [hour, minute] = it.time.split(':').map(Number);
        const base = { title: it.title, body: it.note || TYPE_NAME[it.type], channelId: it.type === 'alarm' ? 'ku-alarm' : 'ku-reminder', extra: { id: it.id } };
        const s = parseYmd(it.date);
        const push = schedule => list.push(Object.assign({ id: n++, schedule: Object.assign({ allowWhileIdle: true }, schedule) }, base));
        const pre = +it.pre || 0;
        if (pre) {
          const pb = { title: 'Baada ya dakika ' + pre, body: it.title, channelId: 'ku-reminder', extra: { id: it.id, pre: 1 } };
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
    photos = list; shownKey = ''; skip = 0; nextSlide(); renderPicks();
  }
  const slotMs = () => Math.max(10, +S.settings.slideSec || 1800) * 1000;
  // "Zisimame": picha moja tu (iliyochaguliwa, au iliyokuwa ikionekana)
  const pinIdx = () => { const pn = S.settings.pin; if (!pn || +S.settings.slideSec) return -1; return photos.findIndex(p => p.url === pn); };
  function nextSlide() {
    clearTimeout(slideTimer);
    if (!photos.length) return;
    const ms = slotMs(), slot = Math.floor(Date.now() / ms);
    slideTimer = setTimeout(() => { skip = 0; nextSlide(); }, ms - (Date.now() % ms) + 400);
    const pi = pinIdx(), idx = pi >= 0 ? pi : (slot + skip) % photos.length, p = photos[idx], key = (pi >= 0 ? 'pin' : slot) + ':' + idx + ':' + p.url.slice(-40);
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
  // Ramani: kiungo cha Google Maps kwa jina la hifadhi
  const PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.3 7-12.2A7 7 0 0 0 5 9.8C5 15.7 12 22 12 22z"/><circle cx="12" cy="9.8" r="2.6"/></svg>';
  const mapUrl = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q + ', Tanzania');
  function openMap(q) {
    const u = mapUrl(q), K = cap && cap.Plugins.KuSaver;
    if (K && K.openUrl) { K.openUrl({ url: u }).catch(() => window.open(u, '_blank')); return; }
    if (desk && desk.openUrl) { desk.openUrl(u); return; }
    window.open(u, '_blank', 'noopener');
  }
  function setBadge(p) {
    const loc = p.title ? `<b>${esc(p.title)}</b>${p.area ? `<span>${esc(p.area)}</span>` : ''}` : '';
    const credit = p.by ? `Picha: ${esc(p.by)} · ${esc(p.src || '')}` : (p.art ? 'Mchoro hai · Kalenda ya Mjue Jirani Yako' : '');
    ['#photoLoc', '#svLoc'].forEach(sel => { const el = $(sel); if (!el) return; el.classList.remove('in'); void el.offsetWidth; el.innerHTML = loc ? `<div class="pin">${loc}</div><small>${credit}</small>` : ''; if (loc) el.classList.add('in'); });
    $('#photoCap').textContent = ''; $('#svCap').textContent = p.title ? p.title : '';
    const real = p.title && !p.art;
    const pb = $('#photoLoc .pin'); if (pb && real) { pb.dataset.map = p.title; pb.title = 'Fungua ' + p.title + ' kwenye Google Maps'; pb.insertAdjacentHTML('afterbegin', PIN_SVG); }
    const wp = $('#wlPlace'); if (wp) {
      wp.hidden = !real; if (!real) return;
      wp.dataset.act = 'map:' + p.title;
      wp.innerHTML = `${PIN_SVG}<span class="wp-t"><b>${esc(p.title)}</b><em>${esc([p.area, p.by ? 'Picha: ' + p.by : ''].filter(Boolean).join('  ·  '))}</em></span><span class="wp-go">Fungua ramani</span>`;
    }
  }
  $('#photoLoc').addEventListener('click', e => { const b = e.target.closest('.pin[data-map]'); if (b) openMap(b.dataset.map); });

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
          // Kivuli laini upande wa maandishi, kisha mstari wa chapa na tarehe (saa hai iko kwenye wallpaper inayosonga)
          const gr = portrait ? g.createLinearGradient(0, 0, 0, H * .6) : g.createLinearGradient(0, 0, W * .62, 0);
          gr.addColorStop(0, 'rgba(4,14,24,.46)'); gr.addColorStop(.6, 'rgba(4,14,24,.14)'); gr.addColorStop(1, 'rgba(4,14,24,0)');
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
          const u = portrait ? W / 100 : H / 100, x = portrait ? W * .07 : W * .06, y = portrait ? H * .22 : H * .44;
          const fb = [[0, .38, '#1eb53a'], [.38, .44, '#fcd116'], [.44, .56, '#111'], [.56, .62, '#fcd116'], [.62, 1, '#00a3dd']], bw = u * 6.4;
          fb.forEach(([a0, a1, col]) => { g.fillStyle = col; g.fillRect(x + bw * a0, y - u * .5, bw * (a1 - a0), u * .5); });
          g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = u * 1.2;
          g.font = `700 ${Math.round(u * 1.25)}px Outfit, sans-serif`;
          if ('letterSpacing' in g) g.letterSpacing = Math.round(u * .4) + 'px';
          g.fillText('MJUE JIRANI YAKO · LINDA TAIFA LAKO', x + bw + u * 1.4, y);
          if ('letterSpacing' in g) g.letterSpacing = '0px';
          g.font = `800 ${Math.round(u * (portrait ? 4.2 : 4.4))}px Outfit, sans-serif`;
          g.fillText(fmtDate(new Date()), x, y + u * 6.2);
          // mahali pa picha: kibao chenye alama ya ramani, juu ya taskbar
          if (p.title && !p.art) {
            const t1 = p.title, t2 = [p.area, p.by ? 'Picha: ' + p.by : ''].filter(Boolean).join('  ·  ');
            const f1 = Math.round(u * 1.7), f2 = Math.round(u * 1.12), px = portrait ? W * .05 : W * .045;
            g.font = `700 ${f1}px Outfit, sans-serif`; const w1 = g.measureText(t1).width;
            g.font = `400 ${f2}px Poppins, sans-serif`; const w2 = g.measureText(t2).width;
            const ip = u * 3.4, bw2 = ip + Math.max(w1, w2) + u * 2.2, bh = u * 5.6;
            const by = H - (portrait ? H * .12 : Math.max(H * .1, 96)) - bh, rr = u * 1.4;
            g.shadowBlur = 0; g.fillStyle = 'rgba(6,20,28,.42)'; g.beginPath();
            if (g.roundRect) g.roundRect(px, by, bw2, bh, rr); else g.rect(px, by, bw2, bh); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = Math.max(1, u * .08); g.stroke();
            const cx = px + u * 1.8, cy = by + bh * .44, r = u * .95;
            g.fillStyle = '#ff5a4f'; g.beginPath(); g.arc(cx, cy, r, Math.PI * .85, Math.PI * .15); g.lineTo(cx, cy + r * 2.1); g.closePath(); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r * .4, 0, Math.PI * 2); g.fill();
            g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = u * .6;
            g.font = `700 ${f1}px Outfit, sans-serif`; g.fillText(t1, px + ip, by + bh * .47);
            g.font = `400 ${f2}px Poppins, sans-serif`; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(t2, px + ip, by + bh * .8);
          }
          // sahihi ndogo chini kulia (juu ya taskbar)
          const ms = Math.max(12, Math.round(u * 1.05)), my = H - (portrait ? u * 9 : u * 6.5);
          g.font = `500 ${ms}px Poppins, sans-serif`; g.textAlign = 'right'; g.shadowBlur = ms * .5;
          const nm = 'Ngosha Multimedia', t2 = ' Love by ';
          g.font = `600 ${ms}px Poppins, sans-serif`; const wN = g.measureText(nm).width;
          g.fillStyle = 'rgba(255,255,255,.88)'; let rx = W - (portrait ? W * .05 : u * 3);
          g.fillText(nm, rx, my); rx -= wN;
          g.font = `500 ${ms}px Poppins, sans-serif`; g.fillStyle = 'rgba(255,255,255,.66)';
          g.fillText(t2, rx, my); rx -= g.measureText(t2).width;
          const hr = ms * .36, hx = rx - hr * 1.3, hy = my - ms * .38;
          g.fillStyle = '#e5484d'; g.beginPath(); g.moveTo(hx, hy + hr);
          g.bezierCurveTo(hx - hr * 2.1, hy - hr * .2, hx - hr * .9, hy - hr * 1.7, hx, hy - hr * .55);
          g.bezierCurveTo(hx + hr * .9, hy - hr * 1.7, hx + hr * 2.1, hy - hr * .2, hx, hy + hr); g.fill();
          rx -= hr * 2.6; g.fillStyle = 'rgba(255,255,255,.66)'; g.fillText('Made with ', rx, my);
          g.textAlign = 'left';
          g.shadowBlur = 0;
          res(c.toDataURL('image/jpeg', .9));
        } catch (e) { res(null); }
      };
      img.onerror = () => res(null); img.src = p.url;
    });
  }
  let wpBusy = false;
  async function maybeWallpaper(p, key, force) {
    if (!S.settings.wallpaper || wpBusy || dream || wall || (desk && desk.isSaver)) return;
    if (!force && desk && S.settings.wpLive) return; // wallpaper inayosonga ikiwa imewashwa, picha tuli haibadilishwi
    if (!force && (S.lastWp === key || cap)) return;   // Android: WallpaperWorker hubadilisha yenyewe kila dakika 30
    const can = (desk && desk.setWallpaper) || (cap && cap.Plugins.KuSaver);
    if (!can) { if (force) { const d = await renderWallpaper(p); if (d) { const a = document.createElement('a'); a.href = d; a.download = 'wallpaper-' + (p.title || 'kalenda').replace(/\W+/g, '-') + '.jpg'; a.click(); toast('Picha imepakuliwa. Ifungue, kisha chagua Set as wallpaper.', { type: 'info', title: 'Wallpaper: ' + (p.title || ''), icon: '🖼' }); } } return; }
    wpBusy = true;
    try {
      const data = await renderWallpaper(p);
      if (!data) return;
      if (desk) { if (!(await desk.setWallpaper(data))) throw 0; }
      else await cap.Plugins.KuSaver.setWallpaper({ data: data.split(',')[1], which: S.settings.wpWhich || 'both' });
      S.lastWp = key; save();
      if (force) toast((p.title ? p.title + ' · ' : '') + (desk ? 'Desktop ya Windows' : { home: 'Skrini ya nyumbani', lock: 'Lock screen', both: 'Nyumbani na lock screen' }[S.settings.wpWhich || 'both']), { title: 'Wallpaper imewekwa', icon: '🖼' });
      refreshWpPrev(p);
    } catch (e) { if (force) toast('Jaribu tena, au weka picha mwenyewe kutoka kwenye Gallery.', { type: 'err', title: 'Wallpaper haikuwekwa' }); }
    finally { wpBusy = false; }
  }
  const currentPhoto = () => { if (!photos.length) return null; const pi = pinIdx(), slot = Math.floor(Date.now() / slotMs()), i = pi >= 0 ? pi : (slot + skip) % photos.length; return { p: photos[i], key: (pi >= 0 ? 'pin' : slot) + ':' + i }; };

  /* ---------- Saa (tick) ---------- */
  let lastMinute = -1;
  function tick() {
    const now = new Date(), f = fmtTime(now), sec = S.settings.showSec ? pad(now.getSeconds()) : '';
    $('#hTime').textContent = f.t; $('#hSec').textContent = sec; $('#hAmPm').textContent = f.ap;
    $('#svTime').textContent = f.t; $('#svSec').textContent = sec; $('#svAmPm').textContent = f.ap;
    if (wall) { $('#wlTime').textContent = f.t; $('#wlSec').textContent = pad(now.getSeconds()); $('#wlAmPm').textContent = f.ap || ''; }
    if (now.getMinutes() !== lastMinute) {
      lastMinute = now.getMinutes();
      renderWall();
      const g = greeting(now.getHours()), ds = fmtDate(now);
      const nm = ownerName(); $('#hGreet').textContent = g + (nm ? ', ' + nm : ''); $('#svGreet').textContent = g + (nm ? ', ' + nm : '');
      $('#hDate').textContent = ds; $('#svDate').textContent = ds;
      const h = holOf(now); $('#hHol').textContent = h || '';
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
      <span class="ty ${it.type}">${svg(ICS[it.type])}</span>
      <span class="tx"><b>${esc(it.title)}</b>${meta ? `<span>${esc(meta)}</span>` : ''}</span>${right}</li>`;
  }
  function renderHome() {
    const now = new Date(), today = ymd(now);
    let rows = itemsOn(today).map(it => itemRow(it, today));
    const late = S.items.filter(it => it.type === 'kazi' && (!it.repeat || it.repeat === 'none') && it.date && it.date < today && !it.done);
    rows = rows.concat(late.map(it => itemRow(it, it.date, { showDate: true }).replace('<span class="tm">', '<span class="tm" style="color:#ff9b9b">')));
    $('#hAgenda').innerHTML = rows.join('') || '<li class="empty">Hakuna ratiba leo. Furahia siku yako.</li>';
    // wiki
    const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    let w = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i); const ds = ymd(d);
      w += `<div class="wd ${ds === today ? 'today' : ''}" data-ds="${ds}" title="${esc(holOf(d))}"><span>${D.daysShort[d.getDay()]}</span><b>${d.getDate()}</b><i class="${itemsOn(ds).length || holOf(d) ? 'has' : ''}"></i></div>`;
    }
    $('#hWeek').innerHTML = w;
    const tip = D.tips[dayOfYear(now) % D.tips.length];
    $('#hTip').innerHTML = `<div class="kick">Tip ya leo</div><h4>${esc(tip.t)}</h4><p>${esc(tip.d)}</p>`;
    rotateJirani();
  }
  let jIdx = Math.floor(Math.random() * D.jirani.length);
  function rotateJirani() {
    const j = D.jirani[jIdx % D.jirani.length];
    const el = $('#hJirani'); el.classList.remove('fade-in'); void el.offsetWidth; el.classList.add('fade-in');
    el.innerHTML = `<div class="kick">Mjue Jirani Yako</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p>`;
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
      const dn = isDone(it, li.dataset.ds); if (dn) chime();
      save(); render();
      toast(it.title, dn ? { title: 'Imekamilika', icon: '🎉' } : { type: 'info', title: 'Imerudishwa kwenye orodha', icon: '↩' });
    } else if (act === 'tog') { it.enabled = it.enabled === false; it.editedAt = Date.now(); save(); render(); toast(it.title, it.enabled ? { title: (it.type === 'alarm' ? 'Alarm' : 'Kikumbusho') + ' imewashwa', icon: '🔔' } : { type: 'info', title: (it.type === 'alarm' ? 'Alarm' : 'Kikumbusho') + ' imezimwa', icon: '🔕' }); }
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
  $('#fDelete').onclick = () => { if (!editing) return; if (!confirm('Futa "' + editing.title + '"?')) return; const gone = editing, at = S.items.indexOf(gone); S.items = S.items.filter(x => x !== gone); save(); $('#modal').hidden = true; render(); toast(gone.title, { type: 'warn', title: 'Imefutwa', icon: '🗑', action: { label: 'Rudisha', fn: () => { S.items.splice(at, 0, gone); save(); render(); toast(gone.title, { title: 'Imerudishwa' }); } } }); };
  $('#itemForm').onsubmit = e => {
    e.preventDefault();
    const o = editing || { id: uid(), createdAt: Date.now() };
    Object.assign(o, { type: fType, title: $('#fTitle').value.trim(), note: $('#fNote').value.trim(), date: $('#fDate').value || (fType === 'kazi' ? '' : ymd(new Date())), time: $('#fTime').value, repeat: $('#fRepeat').value, pri: +$('#fPri').value, pre: +$('#fPre').value, editedAt: Date.now() }); delete o.preFor;
    if (!o.date && o.repeat !== 'none') o.date = ymd(new Date());
    delete o.lastFired; delete o.snoozeUntil;
    if (!editing) S.items.push(o);
    save(); $('#modal').hidden = true; render();
    const nx = nextOccurrence(o, new Date());
    const TN = { kazi: 'Kazi', kikumbusho: 'Kikumbusho', alarm: 'Alarm' }, ic = { kazi: '📝', kikumbusho: '🔔', alarm: '⏰' }[o.type];
    toast(nx ? `${o.title} · ${fmtDate(new Date(nx)).split(',')[0]}, saa ${fmtHM(o.time)}` : o.title, { title: `${TN[o.type]} ${editing ? 'imesasishwa' : 'imeongezwa'}`, icon: ic });
  };

  /* ---------- Elimu ---------- */
  function renderLearn() {
    $('#jiraniGrid').innerHTML = D.jirani.map((j, i) => `<div class="jc"><div class="n">${pad(i + 1)}</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p></div>`).join('');
    const q = ($('#tipSearch').value || '').toLowerCase();
    $('#tipGrid').innerHTML = D.tips.filter(t => !q || (t.t + ' ' + t.d).toLowerCase().includes(q)).map(t => `<div class="tc"><h4>${esc(t.t)}</h4><p>${esc(t.d)}</p></div>`).join('') || '<p class="hint">Hakuna tip inayolingana.</p>';
  }
  $('#tipSearch').oninput = renderLearn;
  let qz = { i: 0, score: 0, answered: false };
  function renderQuiz() {
    const el = $('#quiz');
    if (qz.i >= D.quiz.length) {
      const pct = Math.round(qz.score / D.quiz.length * 100);
      el.innerHTML = `<h3>Umemaliza</h3><p class="q">Alama zako: ${qz.score}/${D.quiz.length} (${pct}%)</p><p class="hint">${pct >= 80 ? 'Vizuri sana. Unaijua elimu hii vizuri.' : 'Soma tips hapo juu kisha jaribu tena.'}</p><br><button class="btn gold" id="qzAgain">Jaribu tena</button>`;
      $('#qzAgain').onclick = () => { qz = { i: 0, score: 0, answered: false }; renderQuiz(); };
      return;
    }
    const Q = D.quiz[qz.i];
    el.innerHTML = `<h3>Jaribu ujuzi wako</h3><div class="qn">SWALI ${qz.i + 1} KATI YA ${D.quiz.length}</div><div class="q">${esc(Q.q)}</div>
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
      $('#svNext').innerHTML = `<i>${when} ${esc(fmtHM(best.it.time))}</i> ${esc(best.it.title)}`;
    } else $('#svNext').innerHTML = '';
  }
  function saverCard() {
    const el = $('#svCard'); el.style.opacity = 0;
    setTimeout(() => {
      const k = cardIdx++ % 3;
      if (k === 1) { const j = D.jirani[(cardIdx >> 1) % D.jirani.length]; el.innerHTML = `<div class="kick">Mjue Jirani Yako</div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p>`; }
      else { const t = D.tips[(dayOfYear(new Date()) + cardIdx) % D.tips.length]; el.innerHTML = `<div class="kick">Je, wajua?</div><h4>${esc(t.t)}</h4><p>${esc(t.d)}</p>`; }
      el.style.opacity = 1;
    }, 700);
  }
  function enterSaver() {
    if (document.body.classList.contains('saving')) return;
    saverStart = Date.now(); lastXY = null;
    document.body.classList.add('saving');
    renderNext(); saverCard(); clearInterval(cardTimer); cardTimer = setInterval(saverCard, 16000);
    // Toleo 1.5: Fullscreen ya HTML haitumiki ndani ya Electron wala Android. Kwenye Android WebView inaficha
    // ukurasa nyuma ya dirisha jeusi (miguso haifiki tena), na kwenye Windows ilikuwa ikigongana na setFullScreen.
    if (!desk && !cap) { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {}); }
    if (desk && !desk.isSaver) desk.setFullScreen(true);
    if (cap && S.settings.keepAwake && cap.Plugins.KeepAwake) cap.Plugins.KeepAwake.keepAwake().catch(() => {});
  }
  function exitSaver() {
    if (!document.body.classList.contains('saving')) return;
    if (desk?.isSaver) return desk.quit();
    if (dream) return;
    document.body.classList.remove('saving'); clearInterval(cardTimer); lastInput = Date.now(); swallowUntil = Date.now() + 450;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (desk) desk.setFullScreen(false);
    if (cap && cap.Plugins.KeepAwake) cap.Plugins.KeepAwake.allowSleep().catch(() => {});
  }
  let swallowUntil = 0;
  window.addEventListener('click', e => { if (Date.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  function onInput(e) {
    lastInput = Date.now();
    if (!document.body.classList.contains('saving') || Date.now() - saverStart < 700) return;
    if (e.type === 'mousemove' || e.type === 'pointermove') {
      if (!lastXY) { lastXY = [e.screenX, e.screenY]; return; }
      if (Math.abs(e.screenX - lastXY[0]) + Math.abs(e.screenY - lastXY[1]) < 12) return;
    }
    if (e.cancelable && e.type !== 'touchstart' && e.type !== 'mousemove' && e.type !== 'wheel') e.preventDefault(); // mguso wa kutoka usibonyeze kitu kilicho nyuma
    exitSaver();
  }
  ['mousemove', 'mousedown', 'pointerdown', 'click', 'keydown', 'wheel', 'touchstart'].forEach(t => window.addEventListener(t, onInput, { capture: true, passive: t === 'mousemove' || t === 'wheel' || t === 'touchstart' }));
  function checkIdle(now) {
    const m = +S.settings.idleMin;
    if (!(m > 0) || !$('#modal').hidden || !$('#ring').hidden || !$('#nameDlg').hidden || wall || dream || (desk && desk.isSaver)) return;
    if (desk && desk.idleState) {
      // Windows: hesabu muda wa kutotumia kompyuta yote, na ujiwashe tu ikiwa dirisha la app liko mbele.
      // Zamani app iliyofichwa kwenye tray ilijiwasha juu ya kazi nyingine na kibodi isiweze kuifunga.
      let st = null; try { st = desk.idleState(); } catch (e) {}
      if (st && st.visible && st.focused && st.idleSec >= m * 60) enterSaver();
      return;
    }
    if (now - lastInput > m * 60000 && !document.hidden) enterSaver();
  }
  $('#openSaver').onclick = () => setTimeout(enterSaver, 50);
  $('#heroSaver').onclick = () => setTimeout(enterSaver, 50);
  const openChat = () => { if (window.HamaHama) window.HamaHama.open(); else toast('Anaandaa majibu, jaribu tena baada ya sekunde chache.', { type: 'warn', title: 'Mr. HamaHama' }); };
  $('#openChat').onclick = openChat; $('#heroChat').onclick = openChat;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#modal').hidden = true; } if (e.key === 'F11' && !desk) { e.preventDefault(); enterSaver(); } });

  /* ---------- Mipangilio ---------- */
  function renderSettings() {
    const st = S.settings;
    $$('#photoSrc button').forEach(b => b.classList.toggle('on', b.dataset.v === st.photoSrc));
    $$('.src-panel').forEach(p => p.classList.toggle('on', p.dataset.p === st.photoSrc));
    renderPicks(); $('#ownerName').value = st.name || ''; $('#wallAuto').checked = !!st.wallpaper; $('#wpLive').checked = st.wpLive !== false; $('#h24').checked = st.h24; $('#showSec').checked = st.showSec; $('#idleMin').value = st.idleMin;
    $('#keepAwake').checked = st.keepAwake; $('#autoStart').checked = st.autoStart; $('#svWait').value = st.svWait || 5;
    $$('#wpWhich button').forEach(b => b.classList.toggle('on', b.dataset.v === (st.wpWhich || 'both')));
    $$('#soundSel button').forEach(b => b.classList.toggle('on', b.dataset.v === st.sound));
    $('#urlList').value = (st.urls || []).join('\n');
    $('#folderInfo').textContent = st.folder ? st.folder : 'Hakuna folda iliyochaguliwa';
    $('#logoPrev').src = st.logo || ''; $('#svLogo').src = st.logo || 'img/mjue-jirani-logo.png'; $('#brandLogo').src = st.logo || 'img/mjue-jirani-logo.png';
    idb.all().then(all => { $('#thumbs').innerHTML = all.slice(0, 40).map(p => `<div style="background-image:url(${URL.createObjectURL(p.blob)})"></div>`).join(''); });
  }
  $('#photoSrc').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.photoSrc = b.dataset.v; save(); renderSettings(); loadPhotos(); toast(b.textContent, { type: 'info', title: 'Chanzo cha picha', icon: '🖼' }); };
  function renderPicks() {
    const st = S.settings, v = String(+st.slideSec ? st.slideSec : 0);
    document.querySelectorAll('#slideSeg button').forEach(b => { const on = b.dataset.v === v || (v !== '0' && !['900', '1800', '3600'].includes(v) && b.dataset.v === '1800'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const pin = +st.slideSec ? '' : st.pin;
    $('#pinHint').textContent = pin ? 'Picha moja imechaguliwa. Bonyeza nyingine kuibadilisha, au chagua muda juu ili zizunguke tena.' : 'Bonyeza picha yoyote hapa chini ili ibaki hiyo hiyo kwenye skrini nzima na wallpaper.';
    $('#pickGrid').innerHTML = photos.slice(0, 80).map((p, i) => `<button type="button" class="pick${pin && p.url === pin ? ' on' : ''}" data-i="${i}" style="background-image:url('${p.url.replace(/'/g, '%27')}')"><span>${esc(p.title || 'Picha ' + (i + 1))}</span><i>Imechaguliwa</i></button>`).join('');
  }
  function picksChanged() { save(); shownKey = ''; nextSlide(); renderPicks(); if (typeof syncAutoWp === 'function') syncAutoWp(); syncWall(); }
  function setPin(url) { S.settings.slideSec = 0; S.settings.pin = url; picksChanged(); }
  $('#slideSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v;
    if (!v) { const c = currentPhoto(); setPin(c ? c.p.url : ''); toast('Picha inayoonekana sasa itabaki hiyo hiyo.', { title: 'Picha zimesimama' }); return; }
    S.settings.slideSec = v; S.settings.pin = ''; picksChanged();
    toast('Picha zitabadilika kila ' + b.textContent.toLowerCase() + '.', { title: 'Muda wa picha' });
  };
  $('#pickGrid').onclick = e => { const b = e.target.closest('.pick'); if (!b) return; const p = photos[+b.dataset.i]; if (!p) return; setPin(p.url); toast((p.title || 'Picha hii') + ' itabaki kwenye skrini.', { title: 'Picha imechaguliwa' }); };
  const setName = v => { S.settings.name = String(v || '').trim().slice(0, 40); S.nameAsked = 1; save(); lastMinute = -1; tick(); };
  $('#ownerName').onchange = e => { setName(e.target.value); toast(S.settings.name ? 'Litaonekana kwenye salamu na screen saver.' : 'Salamu zitakuwa bila jina.', S.settings.name ? { title: `Jina limehifadhiwa: ${ownerName()}`, icon: '👤' } : { type: 'info', title: 'Jina limeondolewa' }); };
  const syncAutoWp = () => { const P = cap?.Plugins.KuSaver; if (!P || !P.setAutoWallpaper) return; P.setAutoWallpaper({ on: !!S.settings.wallpaper, which: S.settings.wpWhich || 'both', items: pinnedParks().map(p => ({ f: p.f, t: p.park, a: p.area, by: p.by })) }).catch(() => {}); };
  if (cap) setTimeout(syncAutoWp, 1500);
  $('#wallAuto').onchange = e => {
    S.settings.wallpaper = e.target.checked; save(); syncAutoWp();
    if (e.target.checked) { const c = currentPhoto(); if (c) maybeWallpaper(c.p, c.key, true); toast('Wallpaper itabadilika yenyewe kila dakika 30, kwa mbuga mpya.', { title: 'Wallpaper hai imewashwa', icon: '🔄' }); }
    else toast('Wallpaper ya sasa itabaki kama ilivyo.', { type: 'info', title: 'Wallpaper hai imezimwa', icon: '⏸' });
  };
  let livePending = false;
  const setWallNow = async () => {
    const c = currentPhoto(); if (!c) return toast('Subiri picha zipakie kwanza.', { type: 'warn', title: 'Hakuna picha bado' });
    const K = cap && cap.Plugins.KuSaver;
    if (S.settings.wpLive && desk && desk.setLiveWall) {
      const d = await renderWallpaper(c.p); if (d) await desk.setWallpaper(d).catch(() => {}); // picha tuli ya akiba app ikifungwa
      const r = await desk.setLiveWall(true).catch(() => ({ ok: false }));
      S.liveOn = !!(r && r.ok); save();
      if (S.liveOn) toast('Picha zinasogea nyuma ya ikoni za desktop. Sogeza kipanya karibu na vikumbusho kuvibonyeza.', { title: 'Wallpaper inayosonga imewekwa', icon: '🖼', ms: 6500 });
      else toast('Windows haikuruhusu wallpaper inayosonga kwenye kompyuta hii. Picha tuli imewekwa badala yake.', { type: 'warn', title: 'Imewekwa picha tuli', ms: 7000 });
      return;
    }
    if (S.settings.wpLive && K && K.openLiveWallpaper) {
      syncWall(); S.settings.wallpaper = false; save(); syncAutoWp(); livePending = true;
      toast('Bonyeza "Set wallpaper" kwenye ukurasa unaofuata, kisha rudi hapa.', { type: 'info', title: 'Wallpaper inayosonga', icon: '📱', ms: 6000 });
      setTimeout(() => K.openLiveWallpaper().catch(() => { livePending = false; toast('Kifaa hiki hakiruhusu wallpaper inayosonga. Zima chaguo hilo uweke picha tuli.', { type: 'err', title: 'Haikufunguka' }); }), 700);
      return;
    }
    if (desk && desk.setLiveWall && S.liveOn) { desk.setLiveWall(false); S.liveOn = false; }
    const was = S.settings.wallpaper; S.settings.wallpaper = true; maybeWallpaper(c.p, c.key, true).then(() => { S.settings.wallpaper = was; save(); });
  };
  $('#wpLive').onchange = e => {
    S.settings.wpLive = e.target.checked; save();
    if (!e.target.checked && desk && desk.setLiveWall && S.liveOn) { desk.setLiveWall(false); S.liveOn = false; save(); toast('Picha tuli itabaki kwenye desktop.', { type: 'info', title: 'Wallpaper inayosonga imezimwa', icon: '⏸' }); }
    else toast(e.target.checked ? 'Bonyeza "Weka kama Wallpaper" kuiwasha.' : 'Wallpaper itakuwa picha tuli.', { type: 'info', title: e.target.checked ? 'Wallpaper inayosonga' : 'Picha tuli', icon: '🖼' });
  };
  $('#wallNow').onclick = setWallNow; $('#heroWall').onclick = setWallNow;
  $('#wpWhich').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.wpWhich = b.dataset.v; save(); renderSettings(); syncAutoWp(); toast('Wallpaper itawekwa: ' + b.textContent, { type: 'info', title: 'Mahali pa wallpaper', icon: '📱' }); };

  /* ---------- Screen saver ya kifaa: weka moja kwa moja ---------- */
  const SV_LABEL = m => m >= 60 ? 'saa ' + m / 60 : 'dakika ' + m;
  async function refreshSaverStatus(announce) {
    const el = $('#svStatus'); let ok = false, txt = '';
    if (desk && desk.screensaverStatus) {
      const r = await desk.screensaverStatus().catch(() => null);
      if (r && r.platform) { ok = r.set; txt = ok ? `Imewekwa · inajiwasha baada ya ${SV_LABEL(Math.round(r.timeoutSec / 60))} bila kutumia kompyuta` : 'Bado haijawekwa kama screen saver ya Windows'; }
    } else if (cap && cap.Plugins.KuSaver?.dreamStatus) {
      const r = await cap.Plugins.KuSaver.dreamStatus().catch(() => null);
      if (r && r.known) { ok = r.ours && r.enabled; txt = ok ? 'Imewekwa · inaonekana simu ikiwa kwenye chaji' : 'Bado haijachaguliwa kama screen saver ya simu'; }
    }
    if (!txt) txt = 'Kwenye kivinjari, skrini nzima inafanya kazi ndani ya app. Kwa screen saver ya kweli tumia app ya Windows au Android.';
    el.textContent = txt; el.className = 'st-status ' + (ok ? 'ok' : 'no');
    $('#svSet').textContent = ok ? 'Screen saver imewekwa ✓' : 'Weka kama Screen Saver';
    if (announce && ok) toast(cap ? 'Simu ikiwa kwenye chaji, saa, jina lako na mbuga zitaonekana.' : txt.split('· ')[1], { title: 'Screen saver imewekwa', icon: '🖥' });
    return ok;
  }
  let dreamPending = false;
  $('#svSet').onclick = async () => {
    if (desk && desk.setScreensaver) {
      const b = $('#svSet'); b.disabled = true; b.textContent = 'Inaweka...';
      const r = await desk.setScreensaver({ timeoutSec: (+S.settings.svWait || 5) * 60 }).catch(() => ({ ok: false }));
      b.disabled = false;
      if (r.ok) { toast(`Itajiwasha baada ya ${SV_LABEL(+S.settings.svWait || 5)} bila kutumia kompyuta.`, { title: 'Screen saver imewekwa', icon: '🖥', action: { label: 'Jaribu', fn: () => setTimeout(enterSaver, 80) } }); }
      else toast(r.reason === 'missing' ? 'Sakinisha app kwa installer ili screen saver ipatikane.' : 'Fungua mipangilio ya Windows na uchague Mjue Jirani Yako.', { type: 'err', title: 'Screen saver haikuwekwa', action: { label: 'Fungua mipangilio', fn: () => desk.openScreensaverSettings() } });
      return refreshSaverStatus();
    }
    const P = cap?.Plugins.KuSaver;
    if (P) {
      dreamPending = true;
      toast('Kwenye Settings gusa Current screen saver, chagua Kalenda ya Mjue Jirani Yako, kisha rudi hapa.', { type: 'info', title: 'Chagua Kalenda ya Mjue Jirani Yako', icon: '👆', ms: 7000 });
      setTimeout(() => P.openDreamSettings().catch(() => toast('Fungua Settings > Display > Screen saver.', { type: 'warn', title: 'Fungua mwenyewe' })), 900);
      return;
    }
    setTimeout(enterSaver, 80);
  };
  if (cap && cap.Plugins.App) cap.Plugins.App.addListener('appStateChange', s => {
    if (!s.isActive) return; takeLaunch();
    if (livePending) { livePending = false; const K = cap.Plugins.KuSaver; K.liveStatus && K.liveStatus().then(r => toast(r && r.ours ? 'Picha zinasogea na vikumbusho vinaonekana kwa mbali. Gusa skrini kuvikoleza.' : 'Hukubonyeza "Set wallpaper". Jaribu tena ukipenda.', r && r.ours ? { title: 'Wallpaper inayosonga imewekwa', icon: '🖼', ms: 6500 } : { type: 'warn', title: 'Wallpaper bado haijawekwa' })).catch(() => {}); }
  });
  if (cap && cap.Plugins.App) cap.Plugins.App.addListener('appStateChange', s => { if (s.isActive && dreamPending) { dreamPending = false; refreshSaverStatus(true).then(ok => { if (!ok) toast('Hukuchagua Kalenda ya Mjue Jirani Yako. Jaribu tena ukipenda.', { type: 'warn', title: 'Screen saver bado haijawekwa' }); }); } });
  $('#svTry').onclick = () => setTimeout(enterSaver, 80);
  $('#svWait').onchange = async e => {
    S.settings.svWait = +e.target.value; save();
    if (desk && desk.setScreensaver) { const st = await desk.screensaverStatus().catch(() => null); if (st && st.set) { const r = await desk.setScreensaver({ timeoutSec: S.settings.svWait * 60 }); if (r.ok) { toast(`Itajiwasha baada ya ${SV_LABEL(S.settings.svWait)}.`, { title: 'Muda umebadilishwa', icon: '⏱' }); return refreshSaverStatus(); } } }
    toast(`Bonyeza "Weka kama Screen Saver" ili kuutumia.`, { type: 'info', title: `Muda: ${SV_LABEL(S.settings.svWait)}`, icon: '⏱' });
  };
  function refreshWpPrev(p) {
    const c = p ? { p } : currentPhoto(); if (!c) return;
    $('#wpPrev').style.backgroundImage = $('#svPrev').style.backgroundImage = `url("${c.p.url.replace(/"/g, '%22')}")`;
    $('#wpPrevLoc').textContent = c.p.title || '';
  }
  const setupNudge = () => setTimeout(() => toast('Unaweza kuweka picha za mbuga kama screen saver na wallpaper.', { type: 'info', title: 'Screen saver na wallpaper', icon: '✨', action: { label: 'Weka sasa', fn: () => go('settings') }, ms: 9000 }), 1800);
  $('#nameForm').onsubmit = e => { e.preventDefault(); setName($('#nameIn').value); $('#nameDlg').hidden = true; renderSettings(); if (S.settings.name) toast('Salamu zako sasa zitakuwa na jina lako.', { title: `Karibu, ${ownerName()}`, icon: '👋' }); setupNudge(); };
  $('#nameSkip').onclick = () => { S.nameAsked = 1; save(); $('#nameDlg').hidden = true; toast('Unaweza kuweka jina lako baadaye kwenye Mipangilio.', { type: 'info', title: 'Sawa', icon: '👌' }); setupNudge(); };
  $('#h24').onchange = e => { S.settings.h24 = e.target.checked; save(); lastMinute = -1; render(); tick(); toast(e.target.checked ? 'Mfano: 18:30' : 'Mfano: 6:30 PM', { type: 'info', title: e.target.checked ? 'Saa 24' : 'Saa 12 (AM/PM)', icon: '🕕' }); };
  $('#showSec').onchange = e => { S.settings.showSec = e.target.checked; save(); toast('', { type: 'info', title: e.target.checked ? 'Sekunde zitaonyeshwa' : 'Sekunde zimefichwa', icon: '⏱' }); };
  $('#idleMin').onchange = e => { S.settings.idleMin = +e.target.value; save(); toast(+e.target.value ? 'Skrini nzima itafunguka baada ya ' + e.target.selectedOptions[0].textContent + ' bila kutumia app.' : 'Skrini nzima haitafunguka yenyewe.', { type: 'info', title: 'Skrini nzima', icon: '🖥' }); };
  $('#keepAwake').onchange = e => { S.settings.keepAwake = e.target.checked; save(); toast('', { type: 'info', title: e.target.checked ? 'Skrini haitazima kwenye skrini nzima' : 'Skrini itazima kama kawaida', icon: '💡' }); };
  $('#autoStart').onchange = e => { S.settings.autoStart = e.target.checked; save(); desk && desk.setAutoStart(e.target.checked); toast(e.target.checked ? 'Alarm zitalia hata ukisahau kufungua app.' : 'Fungua app mwenyewe ili alarm zilie.', { type: e.target.checked ? 'ok' : 'warn', title: e.target.checked ? 'Itaanza pamoja na Windows' : 'Haitaanza na Windows', icon: '🚀' }); };
  const SND = { kengele: 'Kengele', digital: 'Digital', taratibu: 'Taratibu' };
  $('#soundSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.sound = b.dataset.v; save(); renderSettings(); playOnce(b.dataset.v); toast(SND[b.dataset.v], { title: 'Sauti ya alarm imechaguliwa', icon: '🔊' }); };
  $('#testSound').onclick = () => { playOnce(S.settings.sound); toast(SND[S.settings.sound], { type: 'info', title: 'Inacheza sauti', icon: '▶' }); };
  $('#saveUrls').onclick = () => { S.settings.urls = $('#urlList').value.split(/\s+/).map(s => s.trim()).filter(s => /^(https?:|file:|data:)/.test(s)); save(); toast(`Viungo ${S.settings.urls.length} vya picha`, { title: 'Viungo vimehifadhiwa', icon: '🔗' }); loadPhotos(); };
  $('#pickFolder').onclick = async () => { if (!desk) return; const r = await desk.pickFolder(); if (!r) return; S.settings.folder = r.folder; S.settings.photoSrc = 'folder'; save(); renderSettings(); toast(r.folder, { title: `Picha ${r.files.length} zimepatikana`, icon: '📁' }); loadPhotos(); };
  $('#winSaver').onclick = () => desk && desk.openScreensaverSettings();
  $('#askNotif').onclick = async () => { if (cap?.Plugins.LocalNotifications) { const r = await cap.Plugins.LocalNotifications.requestPermissions(); toast(r.display === 'granted' ? 'Alarm na vikumbusho vitalia hata app ikiwa imefungwa.' : 'Ruhusu kwenye Settings > Apps > Mjue Jirani Yako > Notifications.', r.display === 'granted' ? { title: 'Taarifa zimeruhusiwa', icon: '🔔' } : { type: 'err', title: 'Taarifa hazijaruhusiwa' }); syncNative(); } };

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
    e.target.value = ''; S.settings.photoSrc = 'uploads'; save(); renderSettings(); loadPhotos(); toast('Zitaonekana kwenye skrini ya nyumbani na screen saver.', { title: `Picha ${n} zimeongezwa`, icon: '🖼' });
  };
  $('#clearUploads').onclick = async () => { if (!confirm('Futa picha zote ulizopakia?')) return; await idb.clear(); renderSettings(); loadPhotos(); toast('', { type: 'warn', title: 'Picha ulizopakia zimefutwa', icon: '🗑' }); };
  $('#logoFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = await shrink(f, 320, 'image/png'); if (r) { S.settings.logo = r.url; save(); renderSettings(); toast('Itaonekana juu kwenye skrini nzima.', { title: 'Nembo imewekwa', icon: '🏷' }); } e.target.value = ''; };
  $('#logoClear').onclick = () => { S.settings.logo = ''; save(); renderSettings(); toast('', { type: 'info', title: 'Nembo imeondolewa', icon: '🏷' }); };
  $('#exportData').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kalenda-mjue-jirani-${ymd(new Date())}.json`; a.click(); toast(`Kazi ${S.items.length} zimehifadhiwa kwenye faili.`, { title: 'Nakala imepakuliwa', icon: '💾' });
  };
  $('#importData').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const o = JSON.parse(await f.text()); if (!Array.isArray(o.items)) throw 0; S = { items: o.items, settings: Object.assign({}, defaults.settings, o.settings) }; save(); render(); renderSettings(); loadPhotos(); toast(`Kazi ${S.items.length} zimerudishwa.`, { title: 'Data imerudishwa', icon: '📂' }); }
    catch (err) { toast('Chagua faili la .json ulilopakua kutoka kwenye app hii.', { type: 'err', title: 'Faili si sahihi' }); }
    e.target.value = '';
  };

  /* ---------- Urambazaji ---------- */
  let view = 'home';
  function go(v) {
    view = v;
    $$('.nav[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    if (v === 'settings') { refreshSaverStatus(); refreshWpPrev(); }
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

  /* ---------- Wallpaper inayosonga: vikumbusho hafifu, vinakolea ukisogeza kipanya ---------- */
  function wallItems(max = 4) {
    const now = new Date(), out = [];
    S.items.forEach(it => {
      if (it.enabled === false) return;
      if (it.type === 'kazi' && !it.time) { if (it.date === ymd(now) && !it.done) out.push({ it, n: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59).getTime(), lbl: 'Leo' }); return; }
      const n = nextOccurrence(it, now); if (!n || n - now > 7 * 864e5) return;
      const d = new Date(n), dd = Math.round((parseYmd(ymd(d)) - parseYmd(ymd(now))) / 864e5);
      const day = dd === 0 ? 'Leo' : dd === 1 ? 'Kesho' : D.days[d.getDay()];
      out.push({ it, n: +n, lbl: day + (it.time ? ' ' + fmtHM(it.time) : '') });
    });
    return out.sort((a, b) => a.n - b.n).slice(0, max).map(o => ({ id: o.it.id, type: o.it.type, title: o.it.title, when: o.lbl }));
  }
  function renderWall() {
    if (!wall) return;
    const now = new Date(), f = fmtTime(now);
    $('#wlTime').textContent = f.t; $('#wlAmPm').textContent = f.ap || ''; $('#wlDate').textContent = fmtDate(now);
    $('#wlSec').textContent = pad(now.getSeconds());
    const nm = ownerName(); $('#wlGreet').textContent = greeting(now.getHours()) + (nm ? ', ' + nm : '');
    const list = wallItems();
    $('#wlList').innerHTML = list.length ? list.map(o => `<button type="button" class="wl-it ${o.type}" data-act="item:${esc(o.id)}">${svg(ICS[o.type])}<i>${esc(o.when)}</i><span>${esc(o.title)}</span></button>`).join('')
      : '<div class="wl-empty">Hakuna vikumbusho vya karibuni</div>';
  }
  // Windows: dirisha liko nyuma ya ikoni za desktop, kwa hiyo kipanya kinaletwa na Electron
  let wallHot = null, wallNearT = 0;
  function wallPointer(x, y, over) {
    const box = $('#wall'), r = box.getBoundingClientRect(), pad = 90;
    const near = over && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
    box.classList.toggle('near', near); clearTimeout(wallNearT);
    if (near) wallNearT = setTimeout(() => box.classList.remove('near'), 4000);
    const el = over ? document.elementFromPoint(x, y) : null, hot = el && el.closest('[data-act]');
    if (hot !== wallHot) { if (wallHot) wallHot.classList.remove('hot'); if (hot) hot.classList.add('hot'); wallHot = hot; }
    return hot;
  }
  function doAction(a) {
    if (!a || typeof a !== 'string') return;
    if (a.startsWith('map:')) { openMap(a.slice(4)); return; }
    if (a === 'hamahama') { go('home'); setTimeout(openChat, 200); return; }
    if (a.startsWith('item:')) { const it = S.items.find(i => i.id === a.slice(5)); go('tasks'); if (it) setTimeout(() => openForm(it, it.type), 150); return; }
    if (a.startsWith('view:')) go(a.slice(5));
  }
  if (wall) {
    $('#wall').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; if (a.startsWith('map:')) return openMap(a.slice(4)); if (desk && desk.wallAction) desk.wallAction(a); else doAction(a); });
    if (desk && desk.onWallMouse) desk.onWallMouse(m => { const hot = wallPointer(m.x, m.y, m.over); if (m.click && hot) { const a = hot.dataset.act; if (a.startsWith('map:')) openMap(a.slice(4)); else desk.wallAction(a); } });
    // data mpya kutoka app kuu (localStorage ile ile)
    const reload = () => { try { const n = JSON.parse(localStorage.getItem(KEY)); if (n) { S.items = n.items || []; Object.assign(S.settings, n.settings || {}); } } catch (e) {} renderWall(); };
    window.addEventListener('storage', e => { if (e.key === KEY) reload(); });
    setInterval(reload, 30000);
  }
  // Picha iliyochaguliwa (ikiwa ni ya mbuga) inatumika pia na Android; vinginevyo zote zinazunguka
  function pinnedParks() { const all = window.KU_PARKS || [], pn = +S.settings.slideSec ? '' : S.settings.pin; const one = pn ? all.filter(p => pn.endsWith('img/parks/' + p.f + '.jpg')) : []; return one.length ? one : all; }
  // Android: wallpaper inayosonga (KuLiveWallpaper) inapata vikumbusho na picha kutoka hapa
  function syncWall() {
    const K = cap && cap.Plugins.KuSaver; if (!K || !K.setWallData) return;
    const parks = pinnedParks().map(p => ({ f: p.f, title: p.park, area: p.area || '', by: p.by || '' }));
    K.setWallData({ json: JSON.stringify({ items: wallItems(3), parks, slotMs: slotMs(), name: ownerName(), h24: !!S.settings.h24, days: D.days, months: D.months, greetings: D.greetings }) }).catch(() => {});
  }
  function takeLaunch() { const K = cap && cap.Plugins.KuSaver; if (K && K.takeLaunch) K.takeLaunch().then(r => { if (r && r.open) doAction(r.open); }).catch(() => {}); }

  /* ---------- Kuanza ---------- */
  renderLearn(); renderQuiz(); renderSettings(); render(); tick(); loadPhotos(); renderWall(); if (cap) setTimeout(takeLaunch, 600);
  if (!S.settings.name && !S.nameAsked && !dream && !wall && !(desk && desk.isSaver)) setTimeout(() => { $('#nameDlg').hidden = false; $('#nameIn').focus(); }, 900);
  setInterval(tick, 1000);
  initNative();
  if (desk) {
    if (!desk.isSaver && !wall) { desk.saveSnapshot(JSON.stringify(S)); desk.setAutoStart(S.settings.autoStart); }
    desk.onAction && desk.onAction(a => { if (a === 'saver') enterSaver(); else if (a === 'saver:exit') exitSaver(); else if (a.startsWith('view:')) go(a.slice(5)); else doAction(a); });
    if (desk.isSaver) { document.body.classList.add('is-saver'); enterSaver(); }
  }
  if (dream) { document.body.classList.add('is-saver', 'is-dream'); enterSaver(); }
  if (cap && cap.Plugins.App) cap.Plugins.App.addListener('backButton', () => { if (!$('#nameDlg').hidden) $('#nameDlg').hidden = true; else if (!$('#modal').hidden) $('#modal').hidden = true; else if (document.body.classList.contains('saving')) exitSaver(); else if (view !== 'home') go('home'); else cap.Plugins.App.exitApp(); });
  /* ---------- Maudhui ya mtandaoni ---------- */
  const showContentVer = () => { const el = $('#contentVer'); if (el) el.textContent = window.KU_content && window.KU_content.version() ? `Toleo la maudhui: ${window.KU_content.version()} · tips ${D.tips.length}, maswali ${D.quiz.length}` : `Maudhui ya ndani ya app · tips ${D.tips.length}, maswali ${D.quiz.length}`; };
  window.addEventListener('ku-maudhui', () => { Object.keys(holCache).forEach(k => delete holCache[k]); if (qz.i >= D.quiz.length) qz.i = 0; renderLearn(); renderQuiz(); render(); showContentVer(); });
  showContentVer();
  if ($('#contentPull')) $('#contentPull').onclick = async () => {
    if (!window.KU_content) return;
    const b = $('#contentPull'); b.disabled = true;
    const changed = await window.KU_content.pull(true).catch(() => false);
    b.disabled = false; showContentVer();
    toast(changed ? 'Tips, maswali na sikukuu mpya zimeingia.' : navigator.onLine === false ? 'Hakuna intaneti. Nakala iliyohifadhiwa inaendelea kutumika.' : 'Tayari una maudhui ya karibuni.', changed ? { title: 'Maudhui yamesasishwa' } : { type: 'info', title: 'Hakuna mabadiliko' });
  };
  window.__ku = { S, enterSaver, exitSaver, go, fire, photos: () => photos };
})();
