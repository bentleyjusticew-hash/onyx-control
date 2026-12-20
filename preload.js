const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('onyx', {
  metrics: () => ipcRenderer.invoke('metrics'),
  setting: key => ipcRenderer.invoke('open-setting', key),
  tool: key => ipcRenderer.invoke('open-tool', key),
  folder: key => ipcRenderer.invoke('open-folder', key)
});