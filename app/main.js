// Purpose: opens Jack's web app (frontend/index.html) in a normal desktop window and starts the blocker.
// Called by: Electron, as the "main" file in app/package.json.
// Calls: app/desktop/bridge.js (blocking, notifications, AI check) and app/preload.js (the door for the page).
const { app, BrowserWindow, shell, ipcMain, Notification } = require('electron');
const path = require('node:path');
const { setupBridge } = require('./desktop/bridge');
const { opensInBrowser } = require('./desktop/links');

// Why two ways: `Concentr8 --demo-video` for tries from a terminal, and "concentr8Demo" in package.json for the packaged Demo app
// (app-demo.yml sets it), which is opened by double click and cannot take a flag. `--demo` alone is the old plain demo (ADR 0042).
const STAGED = process.argv.includes('--demo-video') || ['true', true].includes(require('./package.json').concentr8Demo);
const DEMO = STAGED || process.argv.includes('--demo');

// Why two places: when the app is packaged, electron-builder copies frontend/ next to the app
// (see "extraResources" in package.json). When started from the repo, we use the folder itself.
function frontendFile() {
  const folder = app.isPackaged ? path.join(process.resourcesPath, 'frontend') : path.join(__dirname, '..', 'frontend');
  return path.join(folder, 'index.html');
}

function openWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 760, // the frontend has a minimum width of 760px (docs/design.md)
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js'), additionalArguments: DEMO ? ['--c8-demo-app'] : [] },
  });
  // Why: `Concentr8 --demo` opens the demo without Google sign-in (ADR 0042); the page reads ?demo.
  win.loadFile(frontendFile(), DEMO ? { query: { demo: STAGED ? 'video' : '1' } } : undefined);

  // Why: links to other sites open in the normal browser, so the app window never leaves the app. This includes the Google
  // sign-in (ADR 0035). Empty windows ("about:blank") are refused quietly, so the page knows it must use the browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (opensInBrowser(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  setupBridge({ ipcMain, Notification, getWindow: () => BrowserWindow.getAllWindows()[0], demo: DEMO });
  openWindow();
  // Why: on a Mac, clicking the dock icon after closing the window should bring the window back.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) openWindow();
  });
});

// Why: on a Mac apps stay open without a window until the user quits; on Windows and Linux we quit.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
