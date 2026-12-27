import React, { useEffect, useState } from 'react'; import Board from './Board.jsx'; import { Pic, State, clock, model, nameOf, plural, short, span } from './bits.jsx';
const TABS = ['Live', 'Today', 'History'];
export default function App() {
  const [snap, setSnap] = useState(null), [tab, setTab] = useState('Live'), [sel, setSel] = useState(null);
  useEffect(() => { crew.onSnapshot(setSnap); crew.snapshot().then(s => s && setSnap(p => p || s)); const k = e => e.key === 'Escape' && setSel(null); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return <><header className="bar"><b>Agent Crew</b><nav className="seg">{TABS.map(t => <button key={t} className={t === tab ? 'on' : ''} onClick={() => { setTab(t); setSel(null); }}>{t}</button>)}</nav></header>
    <main>{!snap ? <div className="empty load">Looking for your agents…</div> : tab === 'Live' ? <Board snap={snap} pick={setSel} sel={sel} /> : tab === 'Today' ? <Today snap={snap} pick={setSel} /> : <History pick={setSel} />}</main>
    {sel && <><div className="veil" onClick={() => setSel(null)} /><Detail key={sel} id={sel} snap={snap} close={() => setSel(null)} pick={setSel} /></>}</>;
}
function Detail({ id, snap, close, pick }) {
  const [d, setD] = useState(null), [, beat] = useState(0);
  useEffect(() => { let on = true; crew.detail(id).then(x => on && setD(x || false)); return () => { on = false; }; }, [id, snap]);
  useEffect(() => { const t = setInterval(() => beat(n => n + 1), 1000); return () => clearInterval(t); }, []);
  if (d === null) return null;
  const parent = d && d.parentId && snap.agents.find(a => a.id === d.parentId), busy = d && (d.status === 'working' || d.status === 'waiting');
  return <aside><button className="x" onClick={close} aria-label="Close">×</button>{!d ? <p>This agent’s log is no longer there.</p> : <>
    <div className="who"><div className="ring"><Pic face={d.face} /></div><div><span>{d.role}, {d.project}</span><h2>{nameOf(d)}</h2><State s={d.status}>{d.status === 'working' ? `Working, started ${span(Date.now() - d.startedAt)} ago` : null}</State></div></div>
    <div className="scroll">
      <section><h3>Task</h3><p className="task">{d.task || d.title || 'No task recorded yet.'}</p></section>
      <section className={busy ? 'now ' + d.status : ''}><h3>{busy ? 'Right now' : 'Last thing'}</h3><p>{d.now}</p></section>
      {!!Object.keys(d.tools).length && <section><h3>Tools used</h3><div className="tools">{Object.entries(d.tools).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => <div key={n}><b>{n}</b><span>{c}</span></div>)}</div></section>}
      <section><h3>Recent moves</h3>{d.moveList.length ? <ul>{d.moveList.slice(0, 25).map((m, i) => <li key={d.moves - i}><time>{clock(m.t)}</time><p>{m.did && <b>{m.did} </b>}{m.what}</p></li>)}</ul> : <p>None yet.</p>}
        {parent && <button className="link" onClick={() => pick(parent.id)}>Started by {nameOf(parent)}</button>}</section>
    </div>
    <footer><div><b>{d.moves}</b><span>moves</span></div><div><b>{short(d.tokens)}</b><span>tokens</span></div><div><b>{model(d.model)}</b><span>model</span></div></footer>
    {d.partial && <small className="note">This is a long session, so the totals cover its recent part.</small>}</>}</aside>;
}
function Today({ snap, pick }) {
  const a = snap.agents.filter(x => x.movesToday || x.tokensToday), by = Object.fromEntries(snap.agents.map(x => [x.id, x])), top = Math.max(1, ...snap.hours), sum = k => a.reduce((n, x) => n + x[k], 0);
  return <div className="page"><h1>Today</h1><div className="tiles">{[[a.length, 'agents worked'], [sum('movesToday').toLocaleString(), 'moves made'], [short(sum('tokensToday')), 'tokens, not counting cached']].map(([n, l]) => <div className="tile" key={l}><b>{n}</b><span>{l}</span></div>)}</div>
    <div className="tile chart"><h3>Moves each hour</h3><div className="bars">{snap.hours.map((n, h) => <div key={h} title={`${String(h).padStart(2, '0')}:00, ${plural(n, 'move')}`}><i style={{ height: n ? `${Math.max(3, n / top * 100)}%` : 0 }} /><span>{h % 3 ? '' : String(h).padStart(2, '0')}</span></div>)}</div></div>
    <h2>Latest moves</h2>{snap.feed.length ? <div className="rows">{snap.feed.slice(0, 40).map((m, i) => { const x = by[m.id]; return <button key={i} className="rowb" onClick={() => pick(m.id)}><span className="dot"><Pic face={x.face} /></span><span className="grow"><b>{nameOf(x)}</b><span>{m.did} {m.what}</span></span><span className="dim">{x.project}</span><time>{clock(m.t)}</time></button>; })}</div> : <p className="dim">Nothing yet today.</p>}</div>;
}
function History({ pick }) {
  const [h, setH] = useState(null), [open, setOpen] = useState(null);
  useEffect(() => { crew.history().then(x => setH(x || [])); }, []);
  if (!h) return <div className="empty load">Reading past sessions…</div>;
  const days = [...Map.groupBy(h, s => new Date(s.at).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }))];
  return <div className="page"><h1>History</h1>{!h.length && <p className="dim">No past sessions found.</p>}{days.map(([d, list]) => <React.Fragment key={d}><h2>{d}</h2><div className="rows">{list.map(s => <React.Fragment key={s.id}>
    <div className="rowb"><button className="hit" onClick={() => pick(s.id)}><span className="dot"><Pic face={s.face} /></span><span className="grow"><b>{s.title}</b><span>{s.project}{s.live ? ', open now' : ''}</span></span></button>
      {s.subs.length > 0 && <button className="chip" onClick={() => setOpen(open === s.id ? null : s.id)}>{plural(s.subs.length, 'agent')}</button>}<time>{clock(s.at)}</time></div>
    {open === s.id && <div className="kids">{s.subs.map(k => <button key={k.id} className="rowb" onClick={() => pick(k.id)}><span className="dot"><Pic face={k.face} /></span><span className="grow"><b>{nameOf(k)}</b><span>{k.role}{k.title && `: ${k.title}`}</span></span></button>)}</div>}</React.Fragment>)}</div></React.Fragment>)}</div>;
}
