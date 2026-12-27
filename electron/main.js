import { app, BrowserWindow, ipcMain, shell } from 'electron'; import { Worker } from 'node:worker_threads'; import path from 'node:path'; import os from 'node:os'; import fs from 'node:fs';
const here = import.meta.dirname, flag = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.resolve(flag('claude-dir') || process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'));
if (flag('user-data')) app.setPath('userData', path.resolve(flag('user-data')));
let win, worker, last, n = 0; const waiting = new Map();
const ask = (call, arg) => new Promise(ok => { waiting.set(++n, ok); worker.postMessage({ n, call, arg }); });
function start() {
  worker = new Worker(new URL('./worker.js', import.meta.url), { workerData: { dir, crewFile: path.join(app.getPath('userData'), 'crew.json') } });
  worker.on('message', m => { if (m.type === 'reply') { waiting.get(m.n)?.(m.data); waiting.delete(m.n); } else { last = m.data; if (win && !win.isDestroyed()) win.webContents.send('snapshot', last); } });
  worker.on('error', e => { console.error('tracker stopped:', e.message); for (const ok of waiting.values()) ok(null); waiting.clear(); setTimeout(start, 2000); });
}
function open() {
  win = new BrowserWindow({ width: 1440, height: 920, minWidth: 900, minHeight: 600, show: false, backgroundColor: '#1d2431', title: 'Agent Crew', titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#c3cad6', height: 40 },
    webPreferences: { preload: path.join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(here, '../dist/index.html'));
}
if (!flag('user-data') && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  ipcMain.handle('snapshot', () => last); ipcMain.handle('detail', (_, id) => ask('detail', String(id))); ipcMain.handle('history', () => ask('history'));
  app.whenReady().then(() => { start(); open(); if (flag('shots')) import('../scripts/shots.js').then(m => m.shoot(win, flag('shots'), app)); });
  app.on('window-all-closed', () => app.quit());
}
