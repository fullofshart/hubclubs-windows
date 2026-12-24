// HubClubs for Windows: a window around the HubClubs site, with its own title bar, loading screen, tray icon and screen picker.
// The site updates itself, so this program only changes when the window around it does.
const { app, BrowserWindow, WebContentsView, Tray, Menu, shell, session, ipcMain, desktopCapturer, nativeImage, screen } = require('electron')
const fs = require('fs'), path = require('path')

const BAR = 34, DARK = '#000000'
const file = (n) => path.join(app.getPath('userData'), n)
const read = (n) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')) } catch { return {} } }
const write = (n, v) => { try { fs.writeFileSync(file(n), JSON.stringify(v)) } catch {} }
const local = (n) => path.join(__dirname, n)

let win, view, tray, quitting = false, live = false, picking = false, retry, picker

app.setAppUserModelId('net.hubclubs.desktop')
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', show)
  app.on('before-quit', () => (quitting = true))
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(open)
}

function origin() { return (!app.isPackaged && process.env.HUBCLUBS_URL) || read('address.json').url || '' } // empty until someone pastes a link to their server
const ours = (u) => { try { return new URL(u).origin === new URL(origin()).origin } catch { return false } }
const outside = (u) => { if (/^(https?|mailto):/i.test(u)) shell.openExternal(u) }

function open() {
  Menu.setApplicationMenu(null)
  const s = read('window.json'), fits = s.x !== undefined && screen.getAllDisplays().some(({ workArea: a }) => s.x >= a.x - 50 && s.y >= a.y - 10 && s.x < a.x + a.width - 100 && s.y < a.y + a.height - 100)
  win = new BrowserWindow({
    width: s.width || 1240, height: s.height || 800, ...(fits ? { x: s.x, y: s.y } : {}), minWidth: 420, minHeight: 500, show: false, title: 'HubClubs', icon: local('icon.ico'), backgroundColor: DARK,
    titleBarStyle: 'hidden', titleBarOverlay: { color: DARK, symbolColor: '#f7f7f3', height: BAR },
    webPreferences: { preload: local('local-preload.js'), sandbox: true, contextIsolation: true },
  })
  s.max && win.maximize()
  win.loadFile(local('shell.html'))
  win.once('ready-to-show', () => { if (!process.argv.includes('--quiet')) win.show(); start() })
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.on('close', (e) => {
    write('window.json', { ...win.getNormalBounds(), max: win.isMaximized() })
    if (!quitting) { e.preventDefault(); win.hide() } // keep running by the clock, so calls and messages still reach you
  })
  for (const ev of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) win.on(ev, fit)
  for (const ev of ['hide', 'minimize', 'show', 'restore']) win.on(ev, () => view?.setVisible(live && win.isVisible() && !win.isMinimized()))
  win.on('focus', () => { win.flashFrame(false); live && view.webContents.focus() })
  permissions()
  makeView()
  makeTray()
  shortcut()
}

function makeView() {
  view = new WebContentsView({ webPreferences: { preload: local('site-preload.js'), sandbox: true, contextIsolation: true, spellcheck: true } })
  view.setBackgroundColor(DARK)
  view.setVisible(false)
  win.contentView.addChildView(view)
  fit()
  const w = view.webContents
  w.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' } })
  w.on('will-navigate', (e) => { if (!ours(e.url)) { e.preventDefault(); outside(e.url) } })
  w.on('will-redirect', (e) => { if (e.isMainFrame && !ours(e.url)) e.preventDefault() })
  w.on('did-navigate', (e, url, code) => { if (code >= 500) fail() })
  w.on('did-fail-load', (e, code, text, url, main) => { if (main && code !== -3) fail() })
  w.on('did-finish-load', () => { if (!w.failed) ready() })
  w.on('render-process-gone', () => fail())
  w.on('enter-html-full-screen', () => { w.big = true; fit() })
  w.on('leave-html-full-screen', () => { w.big = false; fit() })
  w.on('context-menu', (e, p) => {
    const items = p.dictionarySuggestions.slice(0, 4).map((t) => ({ label: t, click: () => w.replaceMisspelling(t) }))
    if (items.length) items.push({ type: 'separator' })
    if (p.linkURL) items.push({ label: 'Copy link', click: () => require('electron').clipboard.writeText(p.linkURL) })
    if (p.isEditable) items.push({ role: 'cut', enabled: p.editFlags.canCut }, { role: 'copy', enabled: p.editFlags.canCopy }, { role: 'paste', enabled: p.editFlags.canPaste })
    else if (p.selectionText) items.push({ role: 'copy' })
    if (items.length) Menu.buildFromTemplate(items).popup({ window: win })
  })
  w.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return
    const c = k.control && !k.alt, z = w.getZoomLevel()
    if (k.key === 'F5' || (c && k.key.toLowerCase() === 'r')) { e.preventDefault(); load() }
    else if (k.key === 'F11') win.setFullScreen(!win.isFullScreen())
    else if (c && ['=', '+'].includes(k.key)) { e.preventDefault(); w.setZoomLevel(Math.min(z + 0.5, 4)) }
    else if (c && k.key === '-') { e.preventDefault(); w.setZoomLevel(Math.max(z - 0.5, -3)) }
    else if (c && k.key === '0') { e.preventDefault(); w.setZoomLevel(0) }
  })
}

function fit() {
  if (!view) return
  const [w, h] = win.getContentSize(), top = view.webContents.big ? 0 : BAR
  view.setBounds({ x: 0, y: top, width: w, height: h - top })
}
async function start() {
  if (!origin()) { // versions before 2 knew their server without being told. The login they left behind says which one it was
    const c = (await session.defaultSession.cookies.get({}).catch(() => [])).find((c) => c.secure && (c.name === 'budhub-session' || c.name.startsWith('remember_web_')))
    if (c) write('address.json', { url: 'https://' + c.domain.replace(/^\./, '') })
  }
  load()
}
function load(to) {
  clearTimeout(retry)
  if (!origin()) return win.webContents.send('state', { fresh: true })
  view.webContents.failed = false; view.webContents.loadURL(to || origin()).catch(() => {})
}
function ready() { live = true; view.setVisible(win.isVisible() && !win.isMinimized()); view.webContents.focus(); win.webContents.send('state', { ok: true }) }
function fail() {
  live = false; view.webContents.failed = true; view.setVisible(false)
  win.webContents.send('state', { ok: false, address: origin() })
  clearTimeout(retry); retry = setTimeout(() => load(), 10000)
}
function show() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus() }

ipcMain.on('retry', (e) => { if (e.sender === win.webContents) load() })
ipcMain.handle('address', (e, text) => {
  if (e.sender !== win.webContents) return
  try {
    const u = new URL(/^\w+:\/\//.test(text) ? text : 'https://' + text)
    if (u.protocol !== 'https:' || !u.hostname.includes('.')) return 'That isn\'t a link to a HubClubs server.'
    write('address.json', { url: u.origin }); load(/^\/invite\/\w+$/.test(u.pathname) ? u.href : undefined); return ''
  } catch { return 'That isn\'t a link to a HubClubs server.' }
})
ipcMain.on('notified', (e) => { if (e.sender === view.webContents && !win.isFocused()) win.flashFrame(true) })
ipcMain.on('show', (e) => { if (e.sender === view.webContents) show() })

function permissions() {
  const ok = ['media', 'notifications', 'display-capture', 'fullscreen', 'clipboard-sanitized-write', 'speaker-selection']
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((w, p, done, d) => done(ok.includes(p) && ours(d.requestingUrl || w.getURL())))
  ses.setPermissionCheckHandler((w, p, from) => ok.includes(p) && ours(from))
  ses.setDisplayMediaRequestHandler(async (req, done) => { const r = ours(req.securityOrigin) ? await pick() : null; try { done(r || {}) } catch {} })
}

/** Lets you choose a screen or a window to share. */
async function pick() {
  if (picker || picking) { picker?.focus(); return null }
  picking = true
  const found = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 340, height: 200 }, fetchWindowIcons: false }).catch(() => []).finally(() => (picking = false))
  if (!found.length) return null
  return new Promise((resolve) => {
    let out = null
    picker = new BrowserWindow({ parent: win, modal: true, width: 780, height: 580, title: 'Share your screen', icon: local('icon.ico'), backgroundColor: DARK, show: false, minimizable: false, maximizable: false, resizable: false,
      titleBarStyle: 'hidden', titleBarOverlay: { color: DARK, symbolColor: '#f7f7f3', height: BAR }, webPreferences: { preload: local('local-preload.js'), sandbox: true, contextIsolation: true } })
    const list = () => found.map((s) => ({ id: s.id, name: s.name, screen: s.id.startsWith('screen'), img: s.thumbnail.toDataURL() }))
    const chosen = (e, id, sound) => { if (e.sender !== picker?.webContents) return; const v = found.find((s) => s.id === id); if (v) out = { video: v, ...(sound ? { audio: 'loopback' } : {}) }; picker.close() }
    ipcMain.handle('sources', list); ipcMain.on('picked', chosen)
    picker.once('ready-to-show', () => picker.show())
    picker.on('closed', () => { ipcMain.removeHandler('sources'); ipcMain.off('picked', chosen); picker = null; resolve(out) })
    picker.loadFile(local('picker.html'))
  })
}

function makeTray() {
  tray = new Tray(nativeImage.createFromPath(local('icon.png')).resize({ width: 32, height: 32 }))
  tray.setToolTip('HubClubs')
  const menu = () => tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open HubClubs', click: show },
    { label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings({ args: ['--quiet'] }).openAtLogin, click: (i) => { app.setLoginItemSettings({ openAtLogin: i.checked, args: ['--quiet'] }); menu() } },
    { type: 'separator' },
    { label: 'Quit HubClubs', click: () => { quitting = true; app.quit() } },
  ]))
  menu()
  tray.on('click', show)
}

/** Windows only shows an app's notifications when its Start menu entry carries the app's id. */
function shortcut() {
  if (process.platform !== 'win32' || !app.isPackaged) return
  try { shell.writeShortcutLink(path.join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs/HubClubs.lnk'), 'create', { target: process.execPath, cwd: path.dirname(process.execPath), description: 'HubClubs', icon: process.execPath, iconIndex: 0, appUserModelId: 'net.hubclubs.desktop' }) } catch {}
}
module.exports = { get win() { return win }, get view() { return view }, get picker() { return picker } }
