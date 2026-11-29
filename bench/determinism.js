'use strict';
const path = require('path');
const { Worker } = require('worker_threads');
const { PARSER_NAMES, save } = require('./lib');

const md = '```js\nlet a = 1;\n```\n\n# 标题\n\n正文 **加粗**。';
function run(parser) {
  return new Promise((resolve) => {
    const w = new Worker(path.join(__dirname, 'worker.js'), { workerData: { task: 'render2', parser, md } });
    let settled = false;
    const finish = (v) => { if (settled) return; settled = true; clearTimeout(t); w.terminate().catch(() => {}); resolve(v); };
    const t = setTimeout(() => finish({ deterministic: null, note: 'timeout' }), 30000);
    w.on('message', finish);
    w.on('error', (e) => finish({ deterministic: null, note: e.message }));
  });
}
(async () => {
  const out = { note: '同一输入间隔 60ms 渲染两次，比较输出是否完全一致', results: {} };
  for (const p of PARSER_NAMES) {
    const r = await run(p);
    out.results[p] = { deterministic: r.deterministic, hashA: r.hashA, hashB: r.hashB };
    console.log(p, r.deterministic);
  }
  console.log('Saved', save('determinism.json', out));
})();
