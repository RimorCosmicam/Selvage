// Native Windows shell, the twin of macos/main.swift: serves the bundled single-file game from a private
// URL scheme, which gives it a stable origin so saved progress persists.
const { app, BrowserWindow, Menu, ipcMain, nativeTheme, net, protocol, screen, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const HOME = 'selvage://game/';
const FILES = path.join(__dirname, 'game');
const COLOUR = '#2a2030';
const placeFile = () => path.join(app.getPath('userData'), 'window.json');

// Old or unusual graphics drivers still get a try, and laptops with two graphics chips use the stronger one.
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.setAppUserModelId('game.selvage.windows');
protocol.registerSchemesAsPrivileged([{ scheme: 'selvage', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let win = null, crashes = 0;

function gameFile(request) {
  const url = new URL(request.url);
  const file = path.normalize(path.join(FILES, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if (url.host !== 'game' || !file.startsWith(FILES + path.sep)) return new Response('', { status: 404 });
  return net.fetch(pathToFileURL(file).href).catch(() => new Response('', { status: 404 }));
}

/** Where the window was last time, if that is still on a screen; otherwise 1280 x 800 of game, or as much as fits. */
function lastPlace() {
  try {
    const p = JSON.parse(fs.readFileSync(placeFile(), 'utf8'));
    if (![p.x, p.y, p.width, p.height].every(Number.isFinite)) return null;
    const a = screen.getDisplayMatching(p).workArea;
    const wide = Math.min(p.x + p.width, a.x + a.width) - Math.max(p.x, a.x), top = p.y - a.y;
    return wide > 100 && top > -20 && top < a.height - 60 ? p : null;
  } catch { return null; }
}
function keepPlace() {
  try { fs.writeFileSync(placeFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() })); } catch { /* next time it opens in the middle */ }
}

/** Gives the game itself this many points, frame not counted, in the middle of the screen it is on. */
function setSize(width, height) {
  if (win.isMaximized()) win.unmaximize();
  const [ow, oh] = win.getSize(), [cw, ch] = win.getContentSize(), a = screen.getDisplayMatching(win.getBounds()).workArea;
  const w = Math.min(Math.round(width) + ow - cw, a.width), h = Math.min(Math.round(height) + oh - ch, a.height);
  win.setBounds({ x: Math.round(a.x + (a.width - w) / 2), y: Math.round(a.y + (a.height - h) / 2), width: w, height: h });
}

function tellPage() {
  if (win && !win.isDestroyed()) win.webContents.executeJavaScript(`window.__selvageDisplay?.({ full: ${win.isFullScreen()} })`).catch(() => {});
}

function open() {
  const place = lastPlace();
  win = new BrowserWindow({
    width: 1280, height: 800, useContentSize: true, minWidth: 900, minHeight: 600, center: true,
    title: 'Selvage', backgroundColor: COLOUR, autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  if (place) { win.setBounds({ x: place.x, y: place.y, width: place.width, height: place.height }); if (place.maximized) win.maximize(); } else setSize(1280, 800);
  win.show();

  const page = win.webContents;
  win.on('enter-full-screen', tellPage);
  win.on('leave-full-screen', tellPage);
  win.on('close', keepPlace);
  win.on('closed', () => { win = null; });
  page.on('did-finish-load', tellPage);

  // F11 and Alt+Enter are what Windows players reach for. Escape stays with the game, where it pauses.
  page.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || !(key.key === 'F11' || (key.key === 'Enter' && key.alt))) return;
    event.preventDefault();
    if (!key.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
  });

  // The game never leaves its own page.
  page.on('will-navigate', (event) => { if (!event.url.startsWith(HOME)) event.preventDefault(); });
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('render-process-gone', (_, why) => { if (why.reason !== 'clean-exit' && ++crashes <= 3) page.reload(); });
  win.loadURL(HOME);
}

// From the game: { quit: true }, { full: Bool }, or { width, height } in points of game area.
ipcMain.on('selvage', (_, body) => {
  if (!win || !body || typeof body !== 'object') return;
  if (body.quit === true) app.quit();
  else if (typeof body.full === 'boolean') { if (body.full !== win.isFullScreen()) win.setFullScreen(body.full); }
  else if (body.width > 0 && body.height > 0 && !win.isFullScreen()) setSize(body.width, body.height);
});

// One game at a time: two would overwrite each other's progress.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    nativeTheme.themeSource = 'dark'; // a dark title bar
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((_, __, answer) => answer(false));
    protocol.handle('selvage', gameFile);
    open();
  });
}
