import { parentPort, workerData } from 'node:worker_threads'; import { Engine } from './engine.js';
const e = new Engine(workerData.dir, { crewFile: workerData.crewFile }); let last = '';
const tick = () => { try { const s = e.snapshot(), j = JSON.stringify(s); if (j !== last) { last = j; parentPort.postMessage({ type: 'snapshot', data: s }); } } catch (err) { console.error('snapshot failed:', err.message); } setTimeout(tick, 1000); };
parentPort.on('message', ({ n, call, arg }) => { let data = null; try { if (call === 'detail') data = e.detail(arg); if (call === 'history') data = e.history(); } catch (err) { console.error(call, 'failed:', err.message); } parentPort.postMessage({ type: 'reply', n, data }); });
tick();
