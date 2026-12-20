const { app, BrowserWindow, ipcMain, shell } = require('electron');
const si = require('systeminformation');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 850, minWidth: 980, minHeight: 680,
    backgroundColor: '#090a0d', title: 'ONYX CONTROL',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile('index.html');
}
app.whenReady().then(() => { createWindow(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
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
