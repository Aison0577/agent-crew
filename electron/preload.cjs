const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('crew', { snapshot: () => ipcRenderer.invoke('snapshot'), detail: id => ipcRenderer.invoke('detail', id), history: () => ipcRenderer.invoke('history'), onSnapshot: f => { ipcRenderer.on('snapshot', (_, s) => f(s)); } });
