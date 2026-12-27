import React, { useEffect, useRef, useState } from 'react'; import { Pic, State, nameOf, plural, short } from './bits.jsx';
const COL = 272, GAP = 46, LEAD = 254, SUB = 224, MAXDONE = 3, HUES = ['#0f766e', '#7c3aed', '#db2777', '#2563eb', '#b45309', '#4d7c0f', '#be123c', '#0e7490'];
const hues = names => { const used = new Set(), out = {}; for (const s of [...names].sort()) { let i = [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length; for (let k = 0; used.has(i) && k < HUES.length; k++) i = (i + 1) % HUES.length; used.add(i); out[s] = HUES[i]; } return out; };
const live = a => a.status === 'working' || a.status === 'waiting';

export default function Board({ snap, pick, sel }) {
  const box = useRef(), [[w, h], setW] = useState([1400, 800]), [more, setMore] = useState({});
  useEffect(() => { const o = new ResizeObserver(([e]) => setW([e.contentRect.width, e.contentRect.height])); o.observe(box.current); return () => o.disconnect(); }, []);
  const on = new Set(snap.live), agents = snap.agents.filter(a => on.has(a.sid)), mains = agents.filter(a => a.kind === 'main').sort((a, b) => a.startedAt - b.startedAt);
  const projects = [...Map.groupBy(mains, a => a.project)], working = agents.filter(a => a.status === 'working').length, need = agents.filter(a => a.status === 'waiting');
  const widths = projects.map(([, m]) => Math.max(300, m.length * COL)), total = widths.reduce((n, x) => n + x + GAP, -GAP), W = Math.max(1180, total + 80), mid = W / 2;
  const hue = hues(projects.map(p => p[0])), cards = [], lines = []; let H = 560, x = mid - total / 2;
  const line = (d, active) => { const k = lines.length; lines.push(<g key={k}><path className="ln" d={d} />{active && <><path className="dots" d={d} /><path className="pulse" d={d} /></>}</g>); };
  projects.forEach(([name, list], pi) => {
    const pw = widths[pi], cx = x + pw / 2, busy = agents.some(a => a.project === name && live(a));
    line(Math.abs(cx - mid) < 2 ? `M${mid} 196 V246` : `M${mid} 196 C${mid} 228 ${cx} 206 ${cx} 246`, busy);
    cards.push(<div key={'p' + name} className="proj glass" style={{ left: cx - 150, top: 246, '--c': hue[name] }}><u>{name[0].toUpperCase()}</u><div><b>{name}</b><span>{plural(list.length, 'session')}</span></div></div>);
    list.forEach((a, i) => {
      const ax = cx + (i - (list.length - 1) / 2) * COL, left = ax - LEAD / 2, subs = agents.filter(s => s.kind === 'sub' && s.sid === a.id).sort((p, q) => p.startedAt - q.startedAt);
      line(Math.abs(ax - cx) < 2 ? `M${cx} 338 V380` : `M${cx} 338 C${cx} 368 ${ax} 350 ${ax} 380`, live(a)); cards.push(<Card key={a.id} a={a} x={left} y={380} w={LEAD} pick={pick} sel={sel} />);
      const over = subs.filter(s => !live(s)), keep = new Set(more[a.id] ? over : over.slice(-MAXDONE)), show = subs.filter(s => live(s) || keep.has(s)), hidden = subs.length - show.length;
      show.forEach((s, k) => { const y = 508 + k * 116; line(`M${left + 14} 486 V${y + 50} H${left + 30}`, s.status === 'working'); cards.push(<Card key={s.id} a={s} x={left + 30} y={y} w={SUB} pick={pick} sel={sel} />); });
      let bottom = 508 + show.length * 116;
      if (hidden || (more[a.id] && over.length > MAXDONE)) { cards.push(<button key={'m' + a.id} className="more" style={{ left: left + 30, top: bottom }} onClick={() => setMore({ ...more, [a.id]: !more[a.id] })}>{hidden ? `Show ${hidden} more finished` : 'Show fewer'}</button>); bottom += 46; }
      H = Math.max(H, bottom + 70);
    }); x += pw + GAP;
  });
  const boss = working ? `${working} of ${plural(agents.length, 'agent')} working` : agents.length ? 'Nobody is working right now' : 'No sessions open';
  const z = Math.max(.6, Math.min(1.15, w / W, Math.max(.85, h / H))), tokens = snap.agents.reduce((n, a) => n + a.tokensToday, 0);
  return <div className="board" ref={box}><div className="stage" style={{ width: W, height: H, zoom: z, marginInline: 'auto' }}>
    <svg width={W} height={H} aria-hidden="true"><path className="ln" d={`M40 112 H${W - 40}`} />{lines}</svg>
    <button className={`side glass ${need.length ? 'alert' : ''}`} style={{ left: 40 }} disabled={!need.length} onClick={() => pick(need[0].id)}><span>Needs you</span><b>{need.length ? plural(need.length, 'agent') : 'Nobody'}</b><small>{need.length ? `${nameOf(need[0])}: ${need[0].now}` : 'No agent is waiting'}</small></button>
    <div className="side glass" style={{ right: 40 }}><span>Tokens today</span><b>{short(tokens)}</b><small>Not counting cached ones</small></div>
    <div className="boss glass" style={{ left: mid - 255 }}><div><span>All projects</span><h1>Claude Code</h1><p>{plural(projects.length, 'project')} open, {plural(mains.length, 'session')}</p><p className="big">{boss}</p></div><Pic face={0} /></div>
    {cards}
    {!mains.length && <div className="empty">{snap.found ? 'Start Claude Code in any project and your crew will show up here.' : `No Claude Code folder found at ${snap.dir}`}</div>}
  </div></div>;
}
const Card = ({ a, x, y, w, pick, sel }) => <button className={`card glass ${a.status} ${sel === a.id ? 'sel' : ''}`} style={{ left: x, top: y, width: w }} onClick={() => pick(a.id)} title={a.title}>
  <span className="av"><Pic face={a.face} /></span><span className="tx"><b>{nameOf(a)}</b><span>{a.role}</span><State s={a.status} /><small>{a.now}</small></span></button>;
