'use strict';
const { parentPort, workerData } = require('worker_threads');
const { PARSERS, plainText } = require('./lib');

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

try {
  const { parser, md, task, iterations } = workerData;
  const render = PARSERS[parser].render;
  if (task === 'render') {
    const t0 = performance.now();
    const out = String(render(md) || '');
    const ms = performance.now() - t0;
    parentPort.postMessage({
      ok: true, ms, len: out.length, hash: hash(out),
      textLen: plainText(out).length,
      unsafe: /<script\b|onerror\s*=|javascript:/i.test(out),
      out: out.slice(0, 500)
    });
  } else if (task === 'render2') {
    const a = String(render(md) || '');
    const wait = Date.now() + 60;
    while (Date.now() < wait) { /* advance clock to catch timestamp-based ids */ }
    const b = String(render(md) || '');
    parentPort.postMessage({ ok: true, deterministic: a === b, hashA: hash(a), hashB: hash(b), len: a.length });
  } else if (task === 'bench') {
    render(md); // warmup
    const heap0 = process.memoryUsage().heapUsed;
    const t0 = performance.now();
    for (let i = 0; i < iterations; i++) render(md);
    const total = performance.now() - t0;
    const heap1 = process.memoryUsage().heapUsed;
    parentPort.postMessage({
      ok: true, iterations, totalMs: total,
      msPerDoc: total / iterations, docsPerSec: 1000 * iterations / total,
      heapDeltaMB: Math.max(0, (heap1 - heap0) / 1048576)
    });
  } else {
    throw new Error('unknown task: ' + task);
  }
} catch (e) {
  parentPort.postMessage({ ok: false, error: (e && e.message) ? e.message : String(e) });
}
