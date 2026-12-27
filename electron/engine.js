// Watches a Claude Code folder (read only) and describes every session and agent in it.
import fs from 'node:fs';
import path from 'node:path';
import { Tail } from './tail.js';
import { newFacts, apply, current, dayKey, phrase } from './parse.js';

const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ls = (d, o) => { try { return fs.readdirSync(d, { withFileTypes: true, ...o }); } catch { return []; } };
const mtime = f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const alivePid = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const nameOf = cwd => String(cwd || '').split(/[\\/]/).filter(Boolean).pop() || 'Unknown project';
const words = s => { s = String(s || 'agent').replace(/[-_:]+/g, ' '); return s[0].toUpperCase() + s.slice(1); };
export const CREW = 18; // face 0 is kept for the boss card

export class Engine {
  constructor(dir, { crewFile, isAlive = alivePid, now = Date.now } = {}) {
    Object.assign(this, { dir, crewFile, isAlive, now, tracked: new Map(), files: new Map(), scanAt: 0, histCache: new Map() });
    this.faces = (crewFile && json(crewFile)) || {};
  }
  midnight() { const d = new Date(this.now()); d.setHours(0, 0, 0, 0); return +d; }

  scan() { // which session logs exist
    for (const p of ls(path.join(this.dir, 'projects'))) if (p.isDirectory()) {
      const d = path.join(this.dir, 'projects', p.name);
      for (const f of ls(d)) if (f.isFile() && f.name.endsWith('.jsonl')) this.files.set(f.name.slice(0, -6), path.join(d, f.name));
    }
  }
  live() {
    const out = new Map();
    for (const f of ls(path.join(this.dir, 'sessions'))) if (f.name.endsWith('.json')) {
      const s = json(path.join(this.dir, 'sessions', f.name));
      if (s?.sessionId && this.isAlive(s.pid)) out.set(s.sessionId, s);
    }
    return out;
  }
  track(id, file, extra) {
    let a = this.tracked.get(id);
    if (!a) {
      const facts = newFacts(), at = mtime(file);
      a = { id, file, facts, cwd: '' };
      a.tail = new Tail(file, r => { if (r.cwd && !a.cwd) a.cwd = r.cwd; apply(facts, r); }, at >= this.midnight() ? this.midnight() : 0);
      this.tracked.set(id, a);
    }
    Object.assign(a, extra); a.tail.read(); return a;
  }
  subs(sid, file) {
    const root = path.join(file.slice(0, -6), 'subagents'), out = [];
    for (const e of ls(root, { recursive: true })) if (e.isFile() && /^agent-.*\.meta\.json$/.test(e.name)) {
      const mf = path.join(e.parentPath, e.name); out.push({ id: e.name.slice(6, -10), sid, metaFile: mf, file: mf.replace(/\.meta\.json$/, '.jsonl') });
    }
    return out;
  }
  face(id, busy) {
    if (this.faces[id] === undefined) {
      const n = Array(CREW).fill(0); for (const b of busy) if (this.faces[b] !== undefined) n[this.faces[b]]++;
      let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const min = Math.min(...n.slice(1)), free = n.map((v, i) => i).filter(i => i && n[i] === min);
      this.faces[id] = free[h % free.length]; this.facesDirty = true;
    }
    return this.faces[id];
  }
  saveFaces() {
    if (!this.facesDirty || !this.crewFile) return; this.facesDirty = false;
    const e = Object.entries(this.faces).slice(-3000); this.faces = Object.fromEntries(e);
    try { fs.writeFileSync(this.crewFile, JSON.stringify(this.faces)); } catch {}
  }
  mainState(a, s) {
    const p = current(a.facts);
    if (!s) return ['done', 'Session closed'];
    if (s.status === 'waiting' || s.waitingFor) return ['waiting', p ? (p.asks ? p.what : `Asks to: ${phrase(p.doing, p.what)}`) : 'Waiting for your answer'];
    if (p?.asks) return ['waiting', p.what];
    if (s.status === 'idle') return ['idle', 'Finished its turn'];
    return ['working', p ? phrase(p.doing, p.what) : 'Thinking'];
  }
  subState(a, parent) {
    const f = a.facts, now = this.now(), p = current(f), last = f.moves.at(-1);
    const resumed = a.meta.finished && f.lastAt > a.metaAt + 10000 && now - f.lastAt < 60000;
    if (a.meta.finished && !resumed) return ['done', last ? phrase(last.did, last.what) : 'Finished'];
    if (!parent || now - Math.max(f.lastAt, a.metaAt) > 15 * 60000) return ['stopped', 'Stopped before finishing'];
    return p?.asks ? ['waiting', p.what] : ['working', p ? phrase(p.doing, p.what) : 'Thinking'];
  }
  row(a, [status, now], today) {
    const f = a.facts, d = f.days[today];
    return { id: a.id, kind: a.kind, sid: a.sid, parentId: a.parentId, role: a.role, title: a.title || '', project: a.project, status, now, face: a.face,
      model: f.model || a.meta?.model || '', startedAt: a.kind === 'main' ? a.startedAt || f.startedAt : f.startedAt, lastAt: f.lastAt, moves: f.moveCount, tokensToday: d?.tokens || 0, movesToday: d?.moves || 0 };
  }
  snapshot() {
    const now = this.now(), today = dayKey(now), mid = this.midnight();
    if (now - this.scanAt > 4000) { this.scan(); this.scanAt = now; }
    const live = this.live();
    if ([...live.keys()].some(id => !this.files.has(id))) this.scan();
    const agents = [], used = new Set();
    for (const [sid, file] of this.files) {
      const s = live.get(sid), subs = this.subsFor(sid, file, !!s, now);
      const recent = mtime(file) >= mid; if (!s && !recent) continue;
      const a = this.track(sid, file, { kind: 'main', sid, role: 'Main session', startedAt: s?.startedAt });
      if (s?.cwd) a.cwd = s.cwd; a.project = nameOf(a.cwd); a.title = s?.name || ''; agents.push([a, () => this.mainState(a, s)]);
      for (const x of subs) {
        const at = mtime(x.file); if (at < mid && !(s && now - at < 15 * 60000)) continue;
        const b = this.track(x.id, x.file, { kind: 'sub', sid }); const ma = mtime(x.metaFile);
        if (ma !== b.metaAt || !b.meta) { b.meta = json(x.metaFile) || b.meta || {}; b.metaAt = ma; }
        Object.assign(b, { role: words(b.meta.agentType), title: b.meta.description || '', project: a.project, parentId: b.meta.parentAgentId || sid });
        agents.push([b, () => this.subState(b, s)]);
      }
    }
    const rows = agents.map(([a, st]) => { a.state = st(); return a; });
    for (const a of rows) if (['working', 'waiting', 'idle'].includes(a.state[0]) && this.faces[a.id] !== undefined) used.add(a.id);
    for (const a of rows) { a.face = this.face(a.id, used); if (a.state[0] !== 'done' && a.state[0] !== 'stopped') used.add(a.id); }
    this.saveFaces();
    const out = rows.map(a => this.row(a, a.state, today)), hours = Array(24).fill(0);
    for (const a of rows) a.facts.days[today]?.hours.forEach((n, i) => { hours[i] += n; });
    const feed = rows.flatMap(a => a.facts.moves.filter(m => m.t >= mid).map(m => ({ ...m, id: a.id }))).sort((x, y) => y.t - x.t).slice(0, 60);
    return { found: fs.existsSync(path.join(this.dir, 'projects')), dir: this.dir, live: [...live.keys()].filter(id => this.files.has(id)), agents: out, hours, feed };
  }
  subsFor(sid, file, isLive, now) { // re-list folders often only for live sessions
    const c = (this.subCache ??= new Map()).get(sid);
    if (c && now - c.at < (isLive ? 900 : 10000)) return c.list;
    const list = this.subs(sid, file); this.subCache.set(sid, { at: now, list }); return list;
  }
  detail(id) {
    let a = this.tracked.get(id);
    if (!a) {
      const file = this.files.get(id);
      if (file) { a = this.track(id, file, { kind: 'main', sid: id, role: 'Main session' }); a.project = nameOf(a.cwd); a.state = ['done', 'Session closed']; }
      else for (const [sid, f] of this.files) {
        const x = this.subs(sid, f).find(s => s.id === id); if (!x) continue;
        const meta = json(x.metaFile) || {};
        a = this.track(id, x.file, { kind: 'sub', sid, meta, metaAt: mtime(x.metaFile), role: words(meta.agentType), title: meta.description || '', parentId: meta.parentAgentId || sid });
        a.project = nameOf(a.cwd); a.state = meta.finished ? ['done', 'Finished'] : ['stopped', 'Stopped before finishing']; break;
      }
      if (!a) return null;
    }
    a.face ??= this.face(id, []); this.saveFaces();
    const f = a.facts, tokens = Object.values(f.days).reduce((n, d) => n + d.tokens, 0);
    // The start of a long log is skipped, so its totals only cover the recent part.
    return { ...this.row(a, a.state || ['done', ''], dayKey(this.now())), task: f.task, tools: f.tools, moveList: [...f.moves].reverse(), tokens, partial: a.tail.partial };
  }
  history(limit = 80) {
    this.scan(); const live = this.live();
    return [...this.files].map(([id, file]) => ({ id, file, at: mtime(file) })).sort((a, b) => b.at - a.at).slice(0, limit).map(({ id, file, at }) => {
      let h = this.histCache.get(id);
      if (!h || h.at !== at) { h = { at, ...peek(file) }; this.histCache.set(id, h); }
      const subs = this.subs(id, file).map(x => { const m = json(x.metaFile) || {}; return { id: x.id, role: words(m.agentType), title: m.description || '', face: this.face(x.id, []) }; });
      return { id, at, title: h.title || 'Untitled session', project: nameOf(h.cwd), live: live.has(id), face: this.face(id, []), subs };
    });
  }
}
function peek(file) { // title and folder, from the two ends of the log
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size, get = (at, n) => { const b = Buffer.alloc(Math.min(n, size - at)); fs.readSync(fd, b, 0, b.length, at); return b.toString('utf8'); };
    const str = (s, k, last) => { const m = [...s.matchAll(new RegExp(`"${k}":("(?:[^"\\\\]|\\\\.)*")`, 'g'))]; const x = last ? m.at(-1) : m[0]; try { return x ? JSON.parse(x[1]) : ''; } catch { return ''; } };
    const head = get(0, 1 << 20), end = get(Math.max(0, size - (1 << 20)), 1 << 20);
    return { cwd: str(head, 'cwd') || str(end, 'cwd'), title: str(end, 'aiTitle', true) || str(head, 'aiTitle', true) };
  } finally { fs.closeSync(fd); }
}
