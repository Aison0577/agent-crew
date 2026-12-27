// Writes a made-up Claude Code folder, used by the demo and the tests.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
export function makeDemo(dir, now = Date.now(), pid = process.pid) {
  fs.rmSync(path.join(dir, 'projects'), { recursive: true, force: true }); fs.rmSync(path.join(dir, 'sessions'), { recursive: true, force: true });
  const put = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
  let n = 0; const iso = ago => new Date(now - ago * 1000).toISOString();
  const log = (cwd, prompt, steps, open, model = 'claude-opus-5-6') => {
    let ago = steps.length * 7 + 5; const L = [{ type: 'user', cwd, timestamp: iso(ago), message: { role: 'user', content: prompt } }];
    steps.forEach(([name, input], k) => {
      const id = `t${++n}`, m = { id: `m${n}`, model, usage: { input_tokens: 900, cache_creation_input_tokens: 2100, cache_read_input_tokens: 50000, output_tokens: 400 } }; ago -= 7;
      L.push({ type: 'assistant', timestamp: iso(ago), message: { ...m, content: [{ type: 'thinking', thinking: '' }] } });
      L.push({ type: 'assistant', timestamp: iso(ago), message: { ...m, content: [{ type: 'tool_use', id, name, input }] } });
      if (!(open && k === steps.length - 1)) L.push({ type: 'user', timestamp: iso(ago - 1), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
    });
    return L.map(x => JSON.stringify(x)).join('\n') + '\n';
  };
  const R = f => ['Read', { file_path: `src/${f}` }], G = p => ['Grep', { pattern: p }], E = f => ['Edit', { file_path: `src/${f}` }], B = d => ['Bash', { command: 'x', description: d }], A = d => ['Agent', { description: d }];
  const session = (proj, sid, status, prompt, steps, subs, extra = {}) => {
    const cwd = `C:\\Code\\${proj}`, base = path.join(dir, 'projects', `C--Code-${proj.replace(/ /g, '-')}`, sid);
    put(base + '.jsonl', log(cwd, prompt, steps, status !== 'idle') + JSON.stringify({ type: 'ai-title', aiTitle: prompt.slice(0, 40) }) + '\n');
    put(path.join(dir, 'sessions', `${sid}.json`), JSON.stringify({ pid, sessionId: sid, cwd, startedAt: now - 900000, status, ...extra }));
    for (const [id, type, desc, done, st] of subs) { put(path.join(base, 'subagents', `agent-${id}.jsonl`), log(cwd, desc, st, !done)); put(path.join(base, 'subagents', `agent-${id}.meta.json`), JSON.stringify({ agentType: type, description: desc, model: 'claude-opus-5-6', finished: done })); }
  };
  session('Bakery Shop', 's-bake1', 'busy', 'Add online cake orders', [R('orders.js'), A('Find the order code'), A('Build the cake form'), A('Read the payment docs')], [
    ['b1', 'Explore', 'Find every place that creates an order', false, [G('createOrder'), R('orders.js'), R('routes.js'), G('orderTotal')]],
    ['b2', 'general-purpose', 'Build the cake order form', false, [R('Form.jsx'), E('Form.jsx'), E('CakeForm.jsx')]],
    ['b3', 'web-fetch', 'Read the payment docs', true, [['WebFetch', { url: 'https://example.com/docs' }]]]]);
  session('Bakery Shop', 's-bake2', 'waiting', 'Clean up old test orders', [R('seed.js'), B('Clear the test orders')], [['b4', 'Plan', 'Plan the clean-up', true, [R('seed.js'), R('db.js')]]], { waitingFor: 'permission prompt' });
  session('Travel Diary', 's-trip', 'busy', 'Review the photo upload change', [A('Review the upload code'), A('Run the tests'), R('upload.js')], [
    ['c1', 'code-reviewer', 'Review the upload code', false, [R('upload.js'), R('resize.js'), G('maxSize')]], ['c2', 'general-purpose', 'Run the tests', false, [B('Run the tests')]]]);
  session('Quiz Night', 's-quiz', 'idle', 'Write the project guide', [R('README.md'), ['Write', { file_path: 'README.md' }]], [['d1', 'Explore', 'List the game modes', true, [G('mode'), R('modes.js')]]]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { makeDemo(process.argv[2] || '.demo', Date.now(), Number(process.argv[3]) || process.ppid); console.log('Demo data written'); }
