const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  showError: (title, message) => ipcRenderer.invoke('show-error', title, message)
});
