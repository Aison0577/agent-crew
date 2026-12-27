// Saves pictures of every screen: electron . --claude-dir=.demo --shots=docs
import fs from 'node:fs'; import path from 'node:path';
export async function shoot(win, out, app) {
  const js = s => win.webContents.executeJavaScript(s), wait = ms => new Promise(r => setTimeout(r, ms)), errs = [];
  win.webContents.on('console-message', e => { if (e.level === 'error') errs.push(e.message); });
  const until = async s => { for (let i = 0; i < 80; i++) { if (await js(`!!document.querySelector(${JSON.stringify(s)})`).catch(() => 0)) return; await wait(100); } throw new Error('never appeared: ' + s); };
  const save = async n => { await wait(500); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, n + '.png'), (await win.webContents.capturePage()).toPNG()); }, tab = n => js(`document.querySelectorAll('.seg button')[${n}].click()`);
  try {
    await until('.boss'); await js(`Promise.all([...faces, ...document.images].map(i => i.decode())).then(() => document.fonts.ready).then(() => 1)`); await wait(1500); await save('live'); if (await js(`!!document.querySelector('.card')`)) { await js(`(document.querySelectorAll('.card')[1]||document.querySelector('.card')).click()`); await until('aside footer'); await save('agent'); }
    await tab(1); await until('.bars'); await save('today'); await tab(2); await until('.rows'); await save('history'); console.log('pictures saved, page errors:', errs.length, errs.join(' | '));
  } catch (e) { console.error(e.message, errs.join(' | ')); process.exitCode = 1; } app.exit(process.exitCode || 0);
}
