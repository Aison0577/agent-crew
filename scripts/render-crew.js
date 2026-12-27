// Draws the 3D crew and saves it as pictures: npm run crew
import { app, BrowserWindow, nativeImage } from 'electron'; import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
app.whenReady().then(async () => {
  const js = (await build({ entryPoints: ['scripts/crew/page.js'], bundle: true, minify: true, write: false, format: 'iife' })).outputFiles[0].text;
  const w = new BrowserWindow({ show: false }); await w.loadURL('about:blank'); await w.webContents.executeJavaScript(js + ';0');
  const all = await w.webContents.executeJavaScript(`Promise.all(crew().map(async([n,u])=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=390;c.height=720;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,390,720);return[n,c.toDataURL('image/webp',.92)]}))`);
  fs.mkdirSync('public/crew', { recursive: true });
  all.forEach(([, u], i) => fs.writeFileSync(`public/crew/${i}.webp`, Buffer.from(u.split(',')[1], 'base64')));
  fs.writeFileSync('src/crew.json', JSON.stringify(all.map(a => a[0])) + '\n');
  const icon = await w.webContents.executeJavaScript(`(async()=>{const i=new Image();i.src=crew()[0][1];await i.decode();const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');const f=g.createLinearGradient(0,0,512,512);f.addColorStop(0,'#5f6f8c');f.addColorStop(1,'#26303f');g.fillStyle=f;g.beginPath();g.roundRect(16,16,480,480,110);g.fill();g.clip();g.drawImage(i,-34,30,580,1071);return c.toDataURL()})()`);
  fs.writeFileSync('build/icon.png', nativeImage.createFromDataURL(icon).toPNG()); console.log(all.length, 'characters'); app.quit();
}).catch(e => { console.error(e); app.exit(1); });
