const { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage } = require('electron');
const si = require('systeminformation');
const path = require('path');

let mainWindow = null;
let tray = null;
let isQuitting = false;

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return createWindow();
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  // Small red ONYX mark shown in the Windows notification area beside the clock.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="8" fill="#111318"/><path d="M16 5 26 11v10l-10 6L6 21V11z" fill="none" stroke="#ff3048" stroke-width="2.5"/><path d="m11 21 5-11 5 11m-8-4h6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const icon = nativeImage.createFromDataURL('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('ONYX CONTROL');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open ONYX CONTROL', click: showWindow },
    { type: 'separator' },
    { label: 'Quit ONYX CONTROL', click: () => { isQuitting = true; app.quit(); } }
  ]));
  tray.on('click', showWindow);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 850, minWidth: 980, minHeight: 680,
    backgroundColor: '#090a0d', title: 'ONYX CONTROL',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  mainWindow = win;
  win.on('close', event => {
    if (!isQuitting && process.platform === 'win32') {
      event.preventDefault();
      win.hide();
    }
  });
  win.loadFile('index.html');
}
app.whenReady().then(() => { createWindow(); if (process.platform === 'win32') createTray(); app.on('activate', showWindow); });
app.on('before-quit', () => { isQuitting = true; });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.handle('metrics', async () => {
  const [load, mem, fs, cpu, graphics, os, temps, battery] = await Promise.all([
    si.currentLoad(), si.mem(), si.fsSize(), si.cpu(), si.graphics(), si.osInfo(),
    si.cpuTemperature().catch(() => ({ main: null })), si.battery().catch(() => ({ hasBattery: false }))
  ]);
  const gpu = graphics.controllers?.find(g => g.utilizationGpu != null) || graphics.controllers?.[0] || {};
  return {
    cpu: Math.round(load.currentLoad || 0), ram: Math.round(mem.used / mem.total * 100),
    ramUsed: mem.used, ramTotal: mem.total,
    storage: fs.map(d => ({ mount: d.mount, used: d.used, size: d.size, percent: d.use })),
    cpuName: [cpu.manufacturer, cpu.brand].filter(Boolean).join(' '),
    gpuName: gpu.model || 'GPU sensor unavailable',
    gpu: gpu.utilizationGpu == null ? null : Math.round(gpu.utilizationGpu),
    cpuTemp: temps.main == null || temps.main < 0 ? null : Math.round(temps.main),
    platform: os.distro, release: os.release, battery: battery.hasBattery ? battery.percent : null
  };
});
ipcMain.handle('open-setting', async (_, key) => {
  const routes = {
    display: 'ms-settings:display', sound: 'ms-settings:sound', bluetooth: 'ms-settings:bluetooth',
    network: 'ms-settings:network', apps: 'ms-settings:appsfeatures', storage: 'ms-settings:storagesense',
    power: 'ms-settings:powersleep', gaming: 'ms-settings:gaming-gamebar', startup: 'ms-settings:startupapps'
  };
  if (routes[key]) await shell.openExternal(routes[key]);
});
ipcMain.handle('open-tool', async (_, key) => {
  const tools = { taskmgr: 'taskmgr.exe', devmgmt: 'devmgmt.msc', dxdiag: 'dxdiag.exe', explorer: 'explorer.exe' };
  if (tools[key]) require('child_process').spawn(tools[key], [], { detached: true, stdio: 'ignore', shell: false }).unref();
});
ipcMain.handle('open-folder', async (_, key) => {
  if (key === 'startup') await shell.openPath(path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup'));
  if (key === 'downloads') await shell.openPath(app.getPath('downloads'));
});
