// The one thing the page may ask of Windows: quit, full screen, or a window size. See src/display.js.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('selvageApp', { postMessage: (body) => ipcRenderer.send('selvage', body) });
