// Daraja salama kati ya ukurasa wa web na Electron
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kuDesk', {
  isSaver: process.argv.includes('--ku-saver'),
  isWall: process.argv.includes('--ku-wall'),
  setLiveWall: on => ipcRenderer.invoke('ku:setLiveWall', !!on),
  liveWallStatus: () => ipcRenderer.invoke('ku:liveWallStatus'),
  openUrl: u => ipcRenderer.send('ku:openUrl', String(u || '')),
  wallAction: a => ipcRenderer.send('ku:wallAction', String(a || '')),
  onWallMouse: cb => ipcRenderer.on('ku-wall-mouse', (e, m) => cb(m)),
  snapshot: () => ipcRenderer.sendSync('ku:getSnapshot'),
  saveSnapshot: json => ipcRenderer.send('ku:saveSnapshot', json),
  pickFolder: () => ipcRenderer.invoke('ku:pickFolder'),
  listFolder: dir => ipcRenderer.invoke('ku:listFolder', dir),
  quit: () => ipcRenderer.send('ku:quit'),
  idleState: () => ipcRenderer.sendSync('ku:idle'),
  setFullScreen: on => ipcRenderer.send('ku:fullscreen', on),
  focus: alarm => ipcRenderer.send('ku:focus', !!alarm),
  setAutoStart: on => ipcRenderer.send('ku:autostart', !!on),
  setScreensaver: opt => ipcRenderer.invoke('ku:setSaver', opt),
  screensaverStatus: () => ipcRenderer.invoke('ku:saverStatus'),
  openScreensaverSettings: () => ipcRenderer.send('ku:winSaver'),
  userName: () => ipcRenderer.sendSync('ku:userName'),
  setWallpaper: dataUrl => ipcRenderer.invoke('ku:setWallpaper', dataUrl),
  onAction: cb => ipcRenderer.on('ku-action', (e, a) => cb(a))
});
