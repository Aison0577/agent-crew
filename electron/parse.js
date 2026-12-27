// Turns Claude Code log records into plain facts about one agent.
const base = p => String(p || '').split(/[\\/]/).filter(Boolean).pop() || '';
const cut = (s, n = 90) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// [what it is doing, what it did, the detail, the tool's plain name]
export function describe(name, input = {}) {
  const i = input || {};
  switch (name) {
    case 'Read': return ['Reading', 'Read', base(i.file_path), 'Read file'];
    case 'Edit': case 'MultiEdit': return ['Editing', 'Edited', base(i.file_path), 'Edit file'];
    case 'Write': return ['Writing', 'Wrote', base(i.file_path), 'Write file'];
    case 'NotebookEdit': return ['Editing', 'Edited', base(i.notebook_path), 'Edit notebook'];
    case 'Grep': return ['Searching', 'Searched', `“${cut(i.pattern, 50)}”`, 'Search'];
    case 'Glob': return ['Finding', 'Looked for', cut(i.pattern, 50), 'Find files'];
    case 'Bash': case 'PowerShell': return i.description ? ['', '', cut(i.description, 80), 'Terminal'] : ['Running', 'Ran', cut(i.command, 80), 'Terminal'];
    case 'WebFetch': { let h = i.url; try { h = new URL(i.url).hostname; } catch {} return ['Opening', 'Opened', cut(h, 60), 'Web page']; }
    case 'WebSearch': return ['Searching the web', 'Searched the web', cut(i.query, 60), 'Web search'];
    case 'Agent': case 'Task': return ['Assigning:', 'Assigned:', cut(i.description, 60), 'Start agent'];
    case 'SendMessage': return ['Messaging', 'Messaged', cut(i.summary || i.to, 60), 'Message'];
    case 'Skill': return ['Using skill', 'Used skill', cut(i.skill, 40), 'Skill'];
    case 'TodoWrite': return ['Updating', 'Updated', 'its to-do list', 'To-do list'];
    case 'AskUserQuestion': return ['Asking', 'Asked', cut(i.questions?.[0]?.question || 'a question', 80), 'Question'];
    case 'ExitPlanMode': return ['Asking', 'Asked', 'you to approve its plan', 'Plan'];
    default: { const n = String(name).replace(/^mcp__.*__/, '').replace(/[_-]+/g, ' '); return ['Using', 'Used', cut(n, 50), cut(n, 28)]; }
  }
}

const ASKS = new Set(['AskUserQuestion', 'ExitPlanMode']);
const clean = s => s.replace(/<(system-reminder|ide_[a-z_]+|command-[a-z]+|local-command-[a-z]+|task-notification)[^>]*>[\s\S]*?<\/\1>/g, '').trim();

export function newFacts() {
  return { task: '', model: '', startedAt: 0, lastAt: 0, moveCount: 0, tools: {}, moves: [], days: {}, pending: new Map(), seen: new Map() };
}
const day = (f, t) => (f.days[dayKey(t)] ??= { tokens: 0, moves: 0, hours: Array(24).fill(0) });

export function apply(f, r) {
  if (r?.type !== 'user' && r?.type !== 'assistant') return;
  const m = r.message; if (!m) return;
  const t = Date.parse(r.timestamp) || f.lastAt;
  if (t) { f.startedAt ||= t; f.lastAt = Math.max(f.lastAt, t); }
  const blocks = Array.isArray(m.content) ? m.content : [{ type: 'text', text: String(m.content ?? '') }];
  if (r.type === 'user') {
    const results = blocks.filter(b => b.type === 'tool_result');
    for (const b of results) f.pending.delete(b.tool_use_id);
    if (!results.length && !r.isMeta) {
      const s = clean(blocks.filter(b => b.type === 'text').map(b => b.text).join('\n'));
      if (s) { f.task = cut(s, 600); f.pending.clear(); }
    }
    return;
  }
  if (m.model && !m.model.startsWith('<')) f.model = m.model;
  const u = m.usage;
  if (u && m.id && t) {
    // One reply is logged in several pieces that repeat its usage. Count it once.
    const n = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0), was = f.seen.get(m.id) || 0;
    if (n > was) { day(f, t).tokens += n - was; f.seen.set(m.id, n); }
  }
  for (const b of blocks) if (b.type === 'tool_use') {
    const [doing, did, what, tool] = describe(b.name, b.input);
    f.pending.set(b.id, { doing, what, asks: ASKS.has(b.name) });
    f.tools[tool] = (f.tools[tool] || 0) + 1; f.moveCount++;
    if (t) { const d = day(f, t); d.moves++; d.hours[new Date(t).getHours()]++; }
    f.moves.push({ t, did, what }); if (f.moves.length > 60) f.moves.shift();
  }
}
export const phrase = (a, b) => `${a} ${b}`.trim();
export const current = f => { const a = [...f.pending.values()]; return a.find(p => p.asks) || a[a.length - 1] || null; };
