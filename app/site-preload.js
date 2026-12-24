const { contextBridge, ipcRenderer, webFrame } = require('electron')
// In the app, desktop notifications start switched on. Anyone can still turn them off in Settings.
try {
  if (!localStorage.getItem('hubclubs.app') && !localStorage.getItem('budhub.app')) { // the app's name until version 2
    const base = { theme: 'dark', sounds: true, desktop: true, compact: false, ptt: false, pttKey: 'Backquote', mic: '', soundVolume: 70, volumes: {} }
    localStorage.setItem('hubclubs.prefs', JSON.stringify({ ...base, ...JSON.parse(localStorage.getItem('hubclubs.prefs') || '{}'), desktop: true }))
    localStorage.setItem('hubclubs.app', '1')
  }
} catch {}
contextBridge.exposeInMainWorld('HUBCLUBS_APP', { notified: () => ipcRenderer.send('notified'), show: () => ipcRenderer.send('show') })
// A clicked notification has to bring the window back from the tray, and a new one makes the taskbar button flash.
webFrame.executeJavaScript(`(() => { const N = window.Notification, focus = window.focus.bind(window); window.focus = () => { HUBCLUBS_APP.show(); focus() }
  window.Notification = class extends N { constructor(...a) { super(...a); HUBCLUBS_APP.notified() } } })()`)
