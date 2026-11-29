// Daraja salama kati ya ukurasa wa web na Electron
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kuDesk', {
  isSaver: process.argv.includes('--ku-saver'),
  snapshot: () => ipcRenderer.sendSync('ku:getSnapshot'),
  saveSnapshot: json => ipcRenderer.send('ku:saveSnapshot', json),
  pickFolder: () => ipcRenderer.invoke('ku:pickFolder'),
  listFolder: dir => ipcRenderer.invoke('ku:listFolder', dir),
  quit: () => ipcRenderer.send('ku:quit'),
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
