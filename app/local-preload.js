const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  onState: (f) => ipcRenderer.on('state', (e, s) => f(s)),
  retry: () => ipcRenderer.send('retry'),
  address: (t) => ipcRenderer.invoke('address', String(t)),
  sources: () => ipcRenderer.invoke('sources'),
  pick: (id, sound) => ipcRenderer.send('picked', String(id), !!sound),
})
