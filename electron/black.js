// Skrini za ziada wakati wa screen saver: zinafunga saver ukigusa kipanya au kibodi
const t0 = Date.now(); let xy = null;
const out = () => { if (Date.now() - t0 > 1200) window.kuDesk ? window.kuDesk.quit() : window.close(); };
addEventListener('mousemove', e => { if (!xy) { xy = [e.screenX, e.screenY]; return; } if (Math.abs(e.screenX - xy[0]) + Math.abs(e.screenY - xy[1]) > 12) out(); });
['mousedown', 'keydown', 'wheel'].forEach(t => addEventListener(t, out));
