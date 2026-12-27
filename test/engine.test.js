import { test } from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Engine } from '../electron/engine.js'; import { makeDemo } from '../scripts/demo-data.js'; import { Tail } from '../electron/tail.js'; import { describe as say, newFacts, apply, current } from '../electron/parse.js';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'crew-'));
const noon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return +d; };
const demo = o => { const d = tmp(), now = noon(); makeDemo(d, now); for (const f of fs.readdirSync(d, { recursive: true })) { const p = path.join(d, f); if (fs.statSync(p).isFile()) fs.utimesSync(p, now / 1000, now / 1000); } return [d, new Engine(d, { now: () => now, isAlive: () => true, ...o })]; };
const by = (s, id) => s.agents.find(a => a.id === id);

test('shows who is working, waiting, idle and done', () => {
  const [, e] = demo(), s = e.snapshot();
  assert.equal(s.agents.length, 11); assert.equal(s.live.length, 4);
  assert.equal(by(s, 's-bake1').status, 'working'); assert.equal(by(s, 's-bake2').status, 'waiting'); assert.equal(by(s, 's-bake2').now, 'Asks to: Clear the test orders'); assert.equal(by(s, 's-quiz').status, 'idle');
  assert.equal(by(s, 'b1').status, 'working'); assert.equal(by(s, 'b1').now, 'Searching “orderTotal”'); assert.equal(by(s, 'b3').status, 'done');
  assert.equal(by(s, 'b1').project, 'Bakery Shop'); assert.equal(by(s, 'b1').parentId, 's-bake1');
});
test('counts each reply once and leaves out cache reads', () => { const [, e] = demo(); assert.equal(by(e.snapshot(), 'b1').tokensToday, 4 * 3400); });
test('active agents get different faces, and keep them after a restart', () => {
  const crewFile = path.join(tmp(), 'crew.json'), [d, e] = demo({ crewFile }), a = e.snapshot().agents, act = a.filter(x => ['working', 'waiting', 'idle'].includes(x.status));
  assert.equal(new Set(act.map(x => x.face)).size, act.length); assert.equal(new Set(a.map(x => x.face)).size, a.length); assert.ok(a.every(x => x.face > 0));
  const b = new Engine(d, { crewFile, now: e.now, isAlive: () => true }).snapshot().agents; for (const x of a) assert.equal(b.find(y => y.id === x.id).face, x.face);
});
test('closed sessions leave the live board, and their open agents count as stopped', () => {
  const [, e] = demo({ isAlive: () => false }), s = e.snapshot(); assert.equal(s.live.length, 0); assert.equal(by(s, 's-bake1').status, 'done'); assert.equal(by(s, 'b1').status, 'stopped');
});
test('details and history work', () => {
  const [, e] = demo(); e.snapshot(); const d = e.detail('b1'); assert.equal(d.task, 'Find every place that creates an order'); assert.equal(d.tools.Search, 2); assert.equal(d.moveList.length, 4);
  const h = e.history(); assert.equal(h.length, 4); assert.equal(h.find(x => x.id === 's-bake1').subs.length, 3); assert.equal(h.find(x => x.id === 's-trip').project, 'Travel Diary'); assert.equal(e.detail('nope'), null);
});
test('a line written in two halves is read once, accents intact', () => {
  const f = path.join(tmp(), 'a.jsonl'), got = [], l = Buffer.from(JSON.stringify({ type: 'user', x: 'Inès' }) + '\n'), k = l.indexOf(0xc3) + 1;
  fs.writeFileSync(f, l.subarray(0, k)); const t = new Tail(f, r => got.push(r)); t.read(); assert.equal(got.length, 0); fs.appendFileSync(f, l.subarray(k)); t.read(); t.read(); assert.deepEqual(got.map(r => r.x), ['Inès']);
});
test('a big log is read from the end but still covers all of today', () => {
  const f = path.join(tmp(), 'b.jsonl'), mid = Date.parse('2026-01-02T00:00:00Z'), pad = 'x'.repeat(1 << 20), L = [];
  for (let i = 0; i < 24; i++) L.push(JSON.stringify({ type: 'user', i, timestamp: new Date(mid + (i - 14) * 60000).toISOString(), pad })); fs.writeFileSync(f, L.join('\n') + '\n');
  const got = []; new Tail(f, r => got.push(r.i), mid).read(); for (let i = 14; i < 24; i++) assert.ok(got.includes(i)); assert.ok(got.length < 24);
});
test('broken lines are skipped', () => { const f = path.join(tmp(), 'c.jsonl'), got = []; fs.writeFileSync(f, '{"type":"user" oops\n{"type":"user","ok":1}\n'); new Tail(f, r => got.push(r)).read(); assert.equal(got.length, 1); });
test('a question to the user counts as needing you until answered', () => {
  const f = newFacts(); apply(f, { type: 'assistant', timestamp: '2026-01-01T00:00:00Z', message: { content: [{ type: 'tool_use', id: 'q', name: 'AskUserQuestion', input: { questions: [{ question: 'Which one?' }] } }] } });
  assert.equal(current(f).asks, true); apply(f, { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'q' }] } }); assert.equal(current(f), null);
});
test('moves read as plain words', () => { assert.deepEqual(say('Read', { file_path: 'C:\\a\\b.js' }).slice(0, 3), ['Reading', 'Read', 'b.js']); assert.equal(say('mcp__drive__search_files', {})[2], 'search files'); assert.equal(say('Bash', { command: 'rm x', description: 'Tidy up' })[2], 'Tidy up'); });
