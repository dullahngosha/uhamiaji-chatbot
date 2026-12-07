// Kalenda ya Mjue Jirani Yako: Electron main process (Windows desktop + screen saver)
const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, screen, nativeImage, shell, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');

const argv = process.argv.slice(1).map(a => a.toLowerCase());
// Windows huita screen saver kwa: /s (onyesha), /c (mipangilio), /p <hwnd> (preview ndogo)
const flag = argv.find(a => /^[\/-][scp](:|$)/.test(a));
const fl = flag ? flag[1] : '';
const isScr = /\.scr$/i.test(process.execPath) || argv.includes('--from-scr');
const MODE = fl === 's' ? 'saver' : fl === 'p' ? 'preview' : (fl === 'c' || (isScr && !fl)) ? 'config' : 'app';
const startHidden = argv.includes('--hidden');

if (MODE === 'preview') { app.quit(); process.exit(0); }
// dirisha la wallpaper liko nyuma ya ikoni; Chromium isilione kama limefunikwa na kuacha kuchora
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// Screen saver inaendeshwa kama process ya pili; inatumia profile yake na kusoma nakala (snapshot) ya data
const SNAP_DIR = path.join(app.getPath('appData'), 'KalendaUhamiaji');
const SNAP = path.join(SNAP_DIR, 'snapshot.json');
if (MODE === 'saver') app.setPath('userData', path.join(app.getPath('appData'), 'KalendaUhamiaji-saver'));
// Data za matoleo ya zamani (jina la zamani la app) zinaendelea kutumika ili kazi na alarm zisipotee
else { const OLD = path.join(app.getPath('appData'), 'Kalenda ya Uhamiaji'); if (fs.existsSync(OLD)) app.setPath('userData', OLD); }

const ICON = path.join(__dirname, 'icon.png');
const INDEX = path.join(__dirname, '..', 'www', 'index.html');
let win = null, tray = null, quitting = false, saverWins = [];

function baseWebPrefs(extra = []) {
  return { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, additionalArguments: extra };
}

/* ---------- Hali ya screen saver ---------- */
// Toleo 1.5: kutoka kwenye saver hakutegemei tena ukurasa wa web. Process kuu yenyewe inasikiliza
// kibodi (before-input-event) na kipanya (mahali pa cursor kila 80ms) kwenye skrini zote, kisha inafunga
// mara moja kwa app.exit. Zamani kibodi haikufika kama dirisha halikupata focus, na skrini ilibaki nyeusi.
let saverT0 = 0, saverDone = false;
function quitSaver() {
  if (saverDone) return; saverDone = true;
  saverWins.forEach(w => { try { if (!w.isDestroyed()) w.hide(); } catch (e) {} });
  setImmediate(() => app.exit(0));
}
function startSaver() {
  const displays = screen.getAllDisplays(), primary = screen.getPrimaryDisplay();
  saverT0 = Date.now();
  displays.forEach(d => {
    const w = new BrowserWindow({
      x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
      frame: false, fullscreen: true, alwaysOnTop: true, skipTaskbar: true, backgroundColor: '#0c3c46', show: true,
      webPreferences: baseWebPrefs(['--ku-saver'])
    });
    w.setAlwaysOnTop(true, 'screen-saver');
    w.webContents.on('before-input-event', (e, inp) => {
      if (Date.now() - saverT0 < 600) return;
      if (inp.type === 'keyDown' || inp.type === 'rawKeyDown' || inp.type === 'mouseDown' || inp.type === 'mouseWheel') quitSaver();
    });
    w.webContents.on('render-process-gone', quitSaver);
    w.webContents.on('unresponsive', quitSaver);
    if (d.id === primary.id) w.loadFile(INDEX);
    else w.loadFile(path.join(__dirname, 'black.html'));
    w.on('closed', quitSaver);
    w.on('blur', () => { if (Date.now() - saverT0 > 1500) quitSaver(); }); // dirisha jingine limekuja mbele (Alt+Tab, Ctrl+Alt+Del)
    saverWins.push(w);
  });
  const main = saverWins.find((w, i) => displays[i].id === primary.id) || saverWins[0];
  try { app.focus({ steal: true }); main.focus(); } catch (e) {}
  let start = null;
  setInterval(() => {
    const p = screen.getCursorScreenPoint();
    if (Date.now() - saverT0 < 600) { start = p; return; }
    if (!start) { start = p; return; }
    if (Math.abs(p.x - start.x) + Math.abs(p.y - start.y) > 10) quitSaver();
  }, 80);
}

/* Skrini nzima ndani ya app (sio saver ya Windows): process kuu inaangalia kipanya pia */
let inAppSaverTimer = null;
function watchInAppSaver(on) {
  clearInterval(inAppSaverTimer); inAppSaverTimer = null;
  if (!on || !win) return;
  const t0 = Date.now(); let start = null;
  inAppSaverTimer = setInterval(() => {
    if (!win || win.isDestroyed()) return watchInAppSaver(false);
    const p = screen.getCursorScreenPoint();
    if (Date.now() - t0 < 700 || !start) { start = p; return; }
    if (Math.abs(p.x - start.x) + Math.abs(p.y - start.y) > 10 || !win.isFocused()) { watchInAppSaver(false); win.webContents.send('ku-action', 'saver:exit'); }
  }, 100);
}

/* ---------- Dirisha kuu ---------- */
function createWindow(show = true) {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 380, minHeight: 600, show: false,
    title: 'Kalenda ya Mjue Jirani Yako', backgroundColor: '#060C24', icon: ICON, autoHideMenuBar: true,
    webPreferences: baseWebPrefs()
  });
  win.removeMenu();
  win.loadFile(INDEX);
  win.once('ready-to-show', () => {
    if (show) { win.show(); }
    if (MODE === 'config') win.webContents.send('ku-action', 'view:settings');
  });
  win.on('close', e => {
    if (quitting || MODE === 'config') return;
    e.preventDefault(); win.hide();
    if (!app.__toldTray && tray) { app.__toldTray = true; tray.displayBalloon && tray.displayBalloon({ title: 'Kalenda ya Mjue Jirani Yako', content: 'Inaendelea kufanya kazi hapa ili alarm na vikumbusho vilie. Bonyeza ikoni kuifungua.', iconType: 'info' }); }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function createTray() {
  const img = nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('Kalenda ya Mjue Jirani Yako');
  const show = () => { win.show(); win.focus(); };
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Fungua Kalenda', click: show },
    { label: 'Skrini nzima (Screen saver)', click: () => { show(); win.webContents.send('ku-action', 'saver'); } },
    { label: 'Ongeza kazi / alarm', click: () => { show(); win.webContents.send('ku-action', 'view:tasks'); } },
    { type: 'separator' },
    { label: 'Funga kabisa', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', show);
}

/* ---------- IPC ---------- */
ipcMain.on('ku:saveSnapshot', (e, json) => { try { fs.mkdirSync(SNAP_DIR, { recursive: true }); fs.writeFileSync(SNAP, json); } catch (err) {} });
ipcMain.on('ku:getSnapshot', e => { try { e.returnValue = fs.readFileSync(SNAP, 'utf8'); } catch (err) { e.returnValue = ''; } });
const IMG = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
function listImages(dir) {
  const out = [];
  const walk = (d, depth) => {
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of ents) {
      if (out.length >= 800) return;
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) walk(p, depth + 1);
      else if (e.isFile() && IMG.test(e.name)) out.push(pathToFileURL(p).href);
    }
  };
  walk(dir, 0);
  return out;
}
ipcMain.handle('ku:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Chagua folda yenye picha', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  return { folder: r.filePaths[0], files: listImages(r.filePaths[0]) };
});
ipcMain.handle('ku:listFolder', (e, dir) => ({ files: dir ? listImages(dir) : [] }));
ipcMain.on('ku:quit', () => { if (MODE === 'saver') quitSaver(); });
ipcMain.on('ku:fullscreen', (e, on) => {
  const w = BrowserWindow.fromWebContents(e.sender); if (!w || MODE === 'saver') return;
  if (on) { if (!w.isVisible()) return; w.setFullScreen(true); w.focus(); }
  else if (w.isFullScreen()) w.setFullScreen(false);
  if (w === win) watchInAppSaver(!!on);
});
ipcMain.on('ku:idle', e => {
  try { e.returnValue = { idleSec: powerMonitor.getSystemIdleTime(), focused: !!(win && win.isFocused()), visible: !!(win && win.isVisible() && !win.isMinimized()) }; }
  catch (err) { e.returnValue = { idleSec: 0, focused: false, visible: false }; }
});
ipcMain.on('ku:focus', (e, alarm) => {
  if (!win || MODE === 'saver') return;
  win.show(); win.focus(); win.flashFrame(true);
  if (alarm) { win.setAlwaysOnTop(true); setTimeout(() => win && win.setAlwaysOnTop(false), 8000); }
});
// Kuanza pamoja na Windows: thamani ile ile ya Registry ambayo installer inaweka
ipcMain.on('ku:autostart', (e, on) => {
  if (!app.isPackaged || process.platform !== 'win32') return;
  const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
  const args = on ? ['add', key, '/v', 'MjueJiraniYako', '/t', 'REG_SZ', '/d', `"${process.execPath}" --hidden`, '/f'] : ['delete', key, '/v', 'MjueJiraniYako', '/f'];
  spawn('reg.exe', args, { stdio: 'ignore', windowsHide: true });
  spawn('reg.exe', ['delete', key, '/v', 'KalendaUhamiaji', '/f'], { stdio: 'ignore', windowsHide: true }); // jina la zamani
});
ipcMain.on('ku:userName', e => {
  try {
    const u = require('os').userInfo().username || '';
    e.returnValue = /^(user|admin|administrator|owner|pc|root|guest)$/i.test(u) ? '' : u.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  } catch (err) { e.returnValue = ''; }
});
let wpFlip = false;
ipcMain.handle('ku:setWallpaper', async (e, dataUrl) => {
  if (process.platform !== 'win32' || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/jpeg;base64,')) return false;
  fs.mkdirSync(SNAP_DIR, { recursive: true });
  wpFlip = !wpFlip;
  const file = path.join(SNAP_DIR, wpFlip ? 'wallpaper-a.jpg' : 'wallpaper-b.jpg');
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const ps = "Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class KuWp { [DllImport(\"user32.dll\", CharSet=CharSet.Unicode)] public static extern int SystemParametersInfo(int a, int b, string c, int d); }'; " +
    "Set-ItemProperty 'HKCU:\\Control Panel\\Desktop' -Name WallpaperStyle -Value 10; Set-ItemProperty 'HKCU:\\Control Panel\\Desktop' -Name TileWallpaper -Value 0; [void][KuWp]::SystemParametersInfo(20, 0, $env:KU_WP, 3)";
  return new Promise(res => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { env: Object.assign({}, process.env, { KU_WP: file }), windowsHide: true, stdio: 'ignore' });
    p.on('exit', code => res(code === 0)); p.on('error', () => res(false));
  });
});
/* ---------- Screen saver ya Windows: weka moja kwa moja ---------- */
const SCR = () => path.join(path.dirname(process.execPath), 'Mjue Jirani Yako.scr');
function runPs(ps, env) {
  return new Promise(res => {
    let out = '';
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { env: Object.assign({}, process.env, env || {}), windowsHide: true });
    p.stdout.on('data', d => { out += d; }); p.on('exit', code => res({ code, out: out.trim() })); p.on('error', () => res({ code: -1, out: '' }));
  });
}
ipcMain.handle('ku:setSaver', async (e, opt) => {
  if (process.platform !== 'win32') return { ok: false, reason: 'platform' };
  if (!fs.existsSync(SCR())) return { ok: false, reason: 'missing' };
  const secs = Math.max(60, Math.min(3600, Math.round(+(opt && opt.timeoutSec) || 300)));
  const ps = "$ErrorActionPreference='Stop'; $p=(New-Object -ComObject Scripting.FileSystemObject).GetFile($env:KU_SCR).ShortPath; " +
    "$k='HKCU:\\Control Panel\\Desktop'; Set-ItemProperty $k -Name 'SCRNSAVE.EXE' -Value $p; Set-ItemProperty $k -Name ScreenSaveActive -Value '1'; Set-ItemProperty $k -Name ScreenSaveTimeOut -Value $env:KU_SECS; " +
    "Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class KuSs { [DllImport(\"user32.dll\")] public static extern int SystemParametersInfo(int a, int b, int c, int d); }'; " +
    "[void][KuSs]::SystemParametersInfo(17, 1, 0, 3); [void][KuSs]::SystemParametersInfo(15, [int]$env:KU_SECS, 0, 3); 'OK'";
  const r = await runPs(ps, { KU_SCR: SCR(), KU_SECS: String(secs) });
  return { ok: r.code === 0 && /OK/.test(r.out), timeoutSec: secs };
});
ipcMain.handle('ku:saverStatus', async () => {
  if (process.platform !== 'win32') return { set: false, platform: false };
  const r = await runPs("$k=Get-ItemProperty 'HKCU:\\Control Panel\\Desktop'; ($k.'SCRNSAVE.EXE') + '|' + $k.ScreenSaveActive + '|' + $k.ScreenSaveTimeOut");
  const [exe = '', act = '', to = ''] = r.out.split('|');
  return { set: /kalend/i.test(exe) && act.trim() === '1', timeoutSec: +to || 0, installed: fs.existsSync(SCR()), platform: true };
});
ipcMain.on('ku:winSaver', () => { spawn('control.exe', ['desk.cpl,,@screensaver'], { detached: true, stdio: 'ignore' }).unref(); });

/* ---------- Wallpaper inayosonga (Windows): dirisha nyuma ya ikoni za desktop ---------- */
const LIVE_FLAG = path.join(SNAP_DIR, 'live-wall.json');
const KUWALL = () => app.isPackaged ? path.join(path.dirname(process.execPath), 'kuwall.exe') : path.join(__dirname, '..', 'build', 'kuwall.exe');
let wallWin = null, wallProc = null, wallWanted = false, wallRetry = 0;
function readLive() { try { return !!JSON.parse(fs.readFileSync(LIVE_FLAG, 'utf8')).on; } catch (e) { return false; } }
function writeLive(on) { try { fs.mkdirSync(SNAP_DIR, { recursive: true }); fs.writeFileSync(LIVE_FLAG, JSON.stringify({ on: !!on })); } catch (e) {} }
function stopWall() {
  wallWanted = false;
  if (wallProc) { try { wallProc.kill(); } catch (e) {} wallProc = null; }
  if (wallWin && !wallWin.isDestroyed()) wallWin.destroy();
  wallWin = null;
}
function startWall() {
  return new Promise(res => {
    if (process.platform !== 'win32' || !fs.existsSync(KUWALL())) return res(false);
    if (wallWin && !wallWin.isDestroyed()) return res(true);
    wallWanted = true;
    const d = screen.getPrimaryDisplay().bounds;
    const w = new BrowserWindow({
      x: d.x, y: d.y, width: d.width, height: d.height, show: false, frame: false, skipTaskbar: true, focusable: false,
      resizable: false, movable: false, minimizable: false, maximizable: false, hasShadow: false, backgroundColor: '#0c3c46',
      webPreferences: baseWebPrefs(['--ku-wall'])
    });
    wallWin = w;
    w.loadFile(INDEX, { query: { wall: '1' } });
    let done = false; const finish = ok => { if (!done) { done = true; res(ok); } };
    w.webContents.once('did-finish-load', () => {
      const hb = w.getNativeWindowHandle(), hwnd = hb.length >= 8 ? hb.readBigUInt64LE(0).toString() : String(hb.readUInt32LE(0));
      const p = spawn(KUWALL(), [hwnd], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
      wallProc = p; let buf = '';
      p.stdout.on('data', chunk => {
        buf += chunk; let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          const f = ln.split(' ');
          if (f[0] === 'ok') { wallRetry = 0; try { w.showInactive(); } catch (e) {} finish(true); }
          else if (f[0] === 'fail') { finish(false); }
          else if ((f[0] === 'm' || f[0] === 'c') && w && !w.isDestroyed()) {
            const sf = screen.getPrimaryDisplay().scaleFactor || 1;
            w.webContents.send('ku-wall-mouse', { x: +f[1] / sf, y: +f[2] / sf, over: f[0] === 'c' || f[3] === '1', click: f[0] === 'c' });
          }
        }
      });
      p.on('exit', () => {
        if (wallProc === p) wallProc = null;
        finish(false);
        // explorer ikijianzisha upya dirisha linapotea: tunalijenga tena
        if (wallWanted && !quitting && wallRetry < 5) { wallRetry++; if (wallWin && !wallWin.isDestroyed()) wallWin.destroy(); wallWin = null; setTimeout(() => wallWanted && startWall(), 4000); }
        else if (!done || !wallWanted) { if (wallWin && !wallWin.isDestroyed()) wallWin.destroy(); wallWin = null; }
      });
      p.on('error', () => finish(false));
    });
    w.on('closed', () => { if (wallWin === w) wallWin = null; });
    setTimeout(() => finish(false), 15000);
  }).then(ok => { if (!ok) { const keep = wallWanted && wallProc; if (!keep) { if (wallWin && !wallWin.isDestroyed()) wallWin.destroy(); wallWin = null; } } return ok; });
}
ipcMain.handle('ku:setLiveWall', async (e, on) => {
  if (!on) { stopWall(); writeLive(false); return { ok: true, on: false }; }
  const ok = await startWall(); writeLive(ok); if (!ok) stopWall();
  return { ok, on: ok };
});
ipcMain.handle('ku:liveWallStatus', () => ({ on: !!(wallWin && !wallWin.isDestroyed() && wallProc), supported: process.platform === 'win32' && fs.existsSync(KUWALL()) }));
ipcMain.on('ku:openUrl', (e, u) => { if (/^https:\/\/www\.google\.com\/maps\//.test(u)) shell.openExternal(u); });
ipcMain.on('ku:wallAction', (e, a) => {
  if (!win) return;
  win.show(); win.focus();
  win.webContents.send('ku-action', a);
});

/* ---------- Kuanza ---------- */
if (MODE === 'saver') {
  app.whenReady().then(startSaver);
  app.on('window-all-closed', () => app.quit());
} else {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) { app.quit(); }
  else {
    app.on('second-instance', (e, args) => {
      if (!win) return;
      win.show(); win.focus();
      if (args.some(a => /^[\/-]c/i.test(a))) win.webContents.send('ku-action', 'view:settings');
    });
    app.setAppUserModelId('tz.kalenda.uhamiaji');
    app.whenReady().then(() => {
      createWindow(!startHidden);
      if (MODE === 'app') { createTray(); if (readLive()) setTimeout(() => startWall(), 2500); }
    });
    app.on('before-quit', () => { quitting = true; wallWanted = false; if (wallProc) try { wallProc.kill(); } catch (e) {} });
    app.on('window-all-closed', () => { if (MODE === 'config') app.quit(); });
  }
}
