import React, { useEffect, useRef, useState } from 'react'; import { Pic, State, nameOf, plural, short } from './bits.jsx';
// Sizes follow the reel's own app: small cards with a lot of room around them.
const COL = 208, GAP = 64, LEAD = 172, SUB = 156, PROJ = 184, BOSS = 270, SIDE = 164, INDENT = 24, MAXDONE = 3;
const Y = { boss: 44, bossEnd: 142, proj: 200, projEnd: 266, lead: 312, leadEnd: 380, sub: 406, step: 76 };
const HUES = ['#0f766e', '#7c3aed', '#db2777', '#2563eb', '#b45309', '#4d7c0f', '#be123c', '#0e7490'];
const hues = names => { const used = new Set(), out = {}; for (const s of [...names].sort()) { let i = [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length; for (let k = 0; used.has(i) && k < HUES.length; k++) i = (i + 1) % HUES.length; used.add(i); out[s] = HUES[i]; } return out; };
const live = a => a.status === 'working' || a.status === 'waiting';

export default function Board({ snap, pick, sel }) {
  const box = useRef(), [[w, h], setW] = useState([1400, 800]), [more, setMore] = useState({}), [zoom, setZoom] = useState(() => Number(localStorage.zoom) || 0), now = useRef(1);
  const zoomTo = v => { const n = v && Math.min(2, Math.max(.35, Math.round(v * 20) / 20)); localStorage.zoom = n || ''; setZoom(n); };
  useEffect(() => { const b = box.current, f = e => { if (e.ctrlKey) { e.preventDefault(); zoomTo(now.current * (e.deltaY < 0 ? 1.1 : .9)); } }; b.addEventListener('wheel', f, { passive: false }); return () => b.removeEventListener('wheel', f); }, []);
  const drag = e => { // hold the background to move around
    if (e.button || e.target.closest('button')) return; const b = box.current, { clientX: x, clientY: y } = e, l = b.scrollLeft, t = b.scrollTop;
    const move = m => { b.scrollLeft = l + x - m.clientX; b.scrollTop = t + y - m.clientY; }, up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); }; addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  useEffect(() => { const o = new ResizeObserver(([e]) => setW([e.contentRect.width, e.contentRect.height])); o.observe(box.current); return () => o.disconnect(); }, []);
  const on = new Set(snap.live), agents = snap.agents.filter(a => on.has(a.sid)), mains = agents.filter(a => a.kind === 'main').sort((a, b) => a.startedAt - b.startedAt);
  const projects = [...Map.groupBy(mains, a => a.project)], working = agents.filter(a => a.status === 'working').length, need = agents.filter(a => a.status === 'waiting');
  const widths = projects.map(([, m]) => Math.max(PROJ, m.length * COL)), total = widths.reduce((n, x) => n + x + GAP, -GAP), W = Math.max(860, total + 80), mid = W / 2;
  const hue = hues(projects.map(p => p[0])), cards = [], lines = []; let H = 440, x = mid - total / 2;
  const line = (d, active) => { const k = lines.length; lines.push(<g key={k}><path className="ln" d={d} />{active && <><path className="dots" d={d} /><path className="pulse" d={d} /></>}</g>); };
  projects.forEach(([name, list], pi) => {
    const pw = widths[pi], cx = x + pw / 2, busy = agents.some(a => a.project === name && live(a));
    line(Math.abs(cx - mid) < 2 ? `M${mid} ${Y.bossEnd} V${Y.proj}` : `M${mid} ${Y.bossEnd} C${mid} ${Y.bossEnd + 38} ${cx} ${Y.proj - 48} ${cx} ${Y.proj}`, busy);
    cards.push(<div key={'p' + name} className="proj glass" style={{ left: cx - PROJ / 2, top: Y.proj, width: PROJ, '--c': hue[name] }}><u>{name[0].toUpperCase()}</u><div><b>{name}</b><span>{plural(list.length, 'session')}</span></div></div>);
    list.forEach((a, i) => {
      const ax = cx + (i - (list.length - 1) / 2) * COL, left = ax - LEAD / 2, subs = agents.filter(s => s.kind === 'sub' && s.sid === a.id).sort((p, q) => p.startedAt - q.startedAt);
      line(Math.abs(ax - cx) < 2 ? `M${cx} ${Y.projEnd} V${Y.lead}` : `M${cx} ${Y.projEnd} C${cx} ${Y.projEnd + 32} ${ax} ${Y.lead - 34} ${ax} ${Y.lead}`, live(a)); cards.push(<Card key={a.id} a={a} x={left} y={Y.lead} w={LEAD} pick={pick} sel={sel} />);
      const over = subs.filter(s => !live(s)), keep = new Set(more[a.id] ? over : over.slice(-MAXDONE)), show = subs.filter(s => live(s) || keep.has(s)), hidden = subs.length - show.length;
      show.forEach((s, k) => { const y = Y.sub + k * Y.step; line(`M${left + 10} ${Y.leadEnd} V${y + 32} H${left + INDENT}`, s.status === 'working'); cards.push(<Card key={s.id} a={s} x={left + INDENT} y={y} w={SUB} pick={pick} sel={sel} />); });
      let bottom = Y.sub + show.length * Y.step;
      if (hidden || (more[a.id] && over.length > MAXDONE)) { cards.push(<button key={'m' + a.id} className="more" style={{ left: left + INDENT, top: bottom }} onClick={() => setMore({ ...more, [a.id]: !more[a.id] })}>{hidden ? `Show ${hidden} more finished` : 'Show fewer'}</button>); bottom += 32; }
      H = Math.max(H, bottom + 60);
    }); x += pw + GAP;
  });
  const boss = working ? `${working} of ${plural(agents.length, 'agent')} working` : agents.length ? 'Nobody is working right now' : 'No sessions open';
  const fit = Math.max(.35, Math.min(1, w / W, h / H)), z = now.current = zoom || Math.max(.75, fit), tokens = snap.agents.reduce((n, a) => n + a.tokensToday, 0);
  return <div className="wrap"><div className="board" ref={box} onPointerDown={drag}><div className="stage" style={{ width: W, height: H, zoom: z, marginInline: 'auto' }}>
    <svg width={W} height={H} aria-hidden="true"><path className="ln" d={`M${mid - BOSS / 2 - 120} 93 H${mid + BOSS / 2 + 120}`} />{lines}</svg>
    <button className={`side glass ${need.length ? 'alert' : ''}`} style={{ left: mid - BOSS / 2 - 90 - SIDE, width: SIDE }} disabled={!need.length} onClick={() => pick(need[0].id)}><span>Needs you</span><b>{need.length ? plural(need.length, 'agent') : 'Nobody'}</b><small>{need.length ? `${nameOf(need[0])}: ${need[0].now}` : 'No agent is waiting'}</small></button>
    <div className="side glass" style={{ left: mid + BOSS / 2 + 90, width: SIDE }}><span>Tokens today</span><b>{short(tokens)}</b><small>Not counting cached ones</small></div>
    <div className="boss glass" style={{ left: mid - BOSS / 2, top: Y.boss, width: BOSS }}><div><span>All projects</span><h1>Claude Code</h1><p>{plural(projects.length, 'project')} open, {plural(mains.length, 'session')}</p><p className="big">{boss}</p></div><Pic face={0} /></div>
    {cards}
    {!mains.length && <div className="empty">{snap.found ? 'Start Claude Code in any project and your crew will show up here.' : `No Claude Code folder found at ${snap.dir}`}</div>}
  </div></div>
    <div className="zoom"><button onClick={() => zoomTo(z - .1)} aria-label="Zoom out">−</button><span>{Math.round(z * 100)}%</span><button onClick={() => zoomTo(z + .1)} aria-label="Zoom in">+</button><button className="wide" onClick={() => zoomTo(0)}>Reset</button></div></div>;
}
const Card = ({ a, x, y, w, pick, sel }) => <button className={`card glass ${a.status} ${sel === a.id ? 'sel' : ''}`} style={{ left: x, top: y, width: w }} onClick={() => pick(a.id)} title={[a.title, a.now].filter(Boolean).join('\n')}>
  <span className="av"><Pic face={a.face} /></span><span className="tx"><b>{nameOf(a)}</b><span>{a.role}</span><State s={a.status} /><small>{a.now}</small></span></button>;
