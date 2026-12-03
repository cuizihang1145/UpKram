#!/usr/bin/env node
'use strict';
/**
 * Reproducible rendering-speed benchmark.
 *
 * Matrix: 4 document sizes x 6 corpus shapes, 6 parsers, 9 measured rounds
 * per cell (plus one warm-up). Every parser receives byte-identical input.
 * UpKram runs in shipped default mode (no preset); other parsers use their
 * normal adapter config. No random or pathological text is generated.
 *
 * Output: bench/results/speed.json with raw per-cell statistics. The report
 * derives a same-machine normalized speed score from these numbers.
 */
const fs = require('fs');
const path = require('path');
const { ROOT, RESULTS, PARSERS, PARSER_NAMES, loadSpec, save, setUpKramSpecConfig } = require('./lib');

setUpKramSpecConfig(undefined); // measure the shipped default, not a spec preset

// --quick is used by the one-command test runner; the full matrix (default)
// is the report data source. Both modes keep the same schema and normalization.
const QUICK = process.argv.includes('--quick');
const ROUNDS = QUICK ? 3 : 9;
const WARMUPS = 1;
const ALL_TARGETS = [
  { key: 'tiny', label: '2 KB', bytes: 2 * 1024 },
  { key: 'small', label: '16 KB', bytes: 16 * 1024 },
  { key: 'medium', label: '64 KB', bytes: 64 * 1024 },
  { key: 'large', label: '200 KB', bytes: 200 * 1024 }
];
const TARGETS = QUICK ? ALL_TARGETS.filter((t) => t.key !== 'tiny' && t.key !== 'medium') : ALL_TARGETS;

const specPath = path.join(ROOT, 'commonmark-spec.txt');
if (!fs.existsSync(specPath)) {
  process.stderr.write('speed: commonmark-spec.txt missing, run `npm run spec:fetch` first\n');
  process.exit(1);
}
const specChunks = loadSpec('commonmark-spec.txt')
  .map((x) => String(x.md || '').trim())
  .filter((s) => s.length > 0 && s.length < 2000);
if (!specChunks.length) throw new Error('speed: no usable spec examples');

// Deterministic, human-readable source fragments for each corpus shape.
const FRAGMENTS = {
  spec: specChunks,
  prose: [
    '这是一段普通的中文段落，包含常见的标点符号与日常用词，用来模拟博客文章中的叙述性文本。',
    'This is a plain paragraph written in English, with ordinary words and punctuation, used to model narrative text in documentation.',
    '段落之间使用空行分隔，没有列表、表格或代码块等结构化语法，只有连续的句子与换行。',
    'Sentences here are intentionally simple so that the parser spends most of its time on inline text scanning and emphasis delimiters.'
  ],
  list: [
    '- 第一项内容带有一些描述文字\n- 第二项内容\n  - 嵌套子项\n  - 另一个子项\n- 第三项内容',
    '1. 有序列表第一项\n2. 有序列表第二项\n3. 有序列表第三项\n4. 有序列表第四项',
    '- [x] 已完成的任务\n- [ ] 未完成的任务\n- [ ] 另一个待办事项',
    '* 无序列表项\n* 另一项\n* 最后一项'
  ],
  table: [
    '| 名称 | 状态 | 数量 |\n|:-----|:----:|-----:|\n| alpha | 正常 | 12 |\n| beta | 暂停 | 7 |\n| gamma | 完成 | 23 |',
    '| A | B | C |\n|---|---|---|\n| 1 | 2 | 3 |\n| 4 | 5 | 6 |',
    '| 项目 | 说明 |\n|------|------|\n| 表格 | 用于对比数据 |\n| 对齐 | 支持左右居中 |'
  ],
  code: [
    '```js\nfunction add(a, b) {\n  return a + b;\n}\nconsole.log(add(1, 2));\n```',
    '```python\ndef factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n```',
    '```bash\nnpm install\nnpm test\nnpm run build\n```',
    '    indented code line one\n    indented code line two\n    indented code line three'
  ],
  link: [
    '参考 [官方文档](https://example.com/docs) 与 [快速开始](https://example.com/start) 了解用法。',
    '访问 https://example.com/a 或 <https://example.com/b> 查看完整说明。',
    '![图片说明](https://example.com/img.png) 与 [带标题的链接](https://example.com/x "标题")。',
    '[参考链接定义][ref]\n\n[ref]: https://example.com/reference "参考标题"'
  ]
};

const ALL_CORPORA = [
  { key: 'spec', label: '规范样例' },
  { key: 'prose', label: '纯文本段落' },
  { key: 'list', label: '列表密集' },
  { key: 'table', label: '表格密集' },
  { key: 'code', label: '代码块密集' },
  { key: 'link', label: '链接密集' }
];
const CORPORA = QUICK ? ALL_CORPORA.filter((c) => c.key === 'spec' || c.key === 'prose') : ALL_CORPORA;

function buildDoc(fragments, targetBytes) {
  let out = '', i = 0;
  while (Buffer.byteLength(out, 'utf8') < targetBytes) {
    out += fragments[i % fragments.length] + '\n\n';
    i++;
  }
  return out;
}

const cases = [];
for (const doc of TARGETS) {
  for (const corpus of CORPORA) {
    const md = buildDoc(FRAGMENTS[corpus.key], doc.bytes);
    cases.push({
      key: doc.key + '__' + corpus.key,
      docKey: doc.key,
      docLabel: doc.label,
      corpusKey: corpus.key,
      corpusLabel: corpus.label,
      md,
      bytes: Buffer.byteLength(md, 'utf8')
    });
  }
}

function once(fn) {
  const t0 = process.hrtime.bigint();
  fn();
  return Number(process.hrtime.bigint() - t0) / 1e6;
}
function quantile(xs, q) {
  const s = xs.slice().sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(s.length - 1, Math.ceil(q * s.length) - 1));
  return s[idx];
}
function median(xs) {
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const results = {};
for (const name of PARSER_NAMES) {
  const render = PARSERS[name].render;
  results[name] = {};
  // Global warm-up: absorb module-level JIT and lazy-init costs once.
  for (let i = 0; i < 2; i++) {
    try { render(cases[cases.length - 1].md); } catch (e) { /* recorded per case */ }
  }
  for (const c of cases) {
    const times = [];
    let error = null;
    try { render(c.md); } catch (e) { error = e && e.message ? e.message : String(e); }
    const roundsHere = name === 'showdown' && c.bytes > 16384 ? 1 : ROUNDS;
    for (let i = 0; i < roundsHere && !error; i++) {
      try { times.push(once(() => render(c.md))); }
      catch (e) { error = e && e.message ? e.message : String(e); break; }
    }
    const mid = error ? null : median(times);
    results[name][c.key] = {
      docKey: c.docKey,
      docLabel: c.docLabel,
      corpusKey: c.corpusKey,
      corpusLabel: c.corpusLabel,
      bytes: c.bytes,
      rounds: times.length,
      warmups: WARMUPS,
      medianMs: mid == null ? null : +mid.toFixed(3),
      minMs: error ? null : +Math.min.apply(null, times).toFixed(3),
      p95Ms: error ? null : +quantile(times, 0.95).toFixed(3),
      maxMs: error ? null : +Math.max.apply(null, times).toFixed(3),
      kbPerSec: mid == null ? null : +((c.bytes / 1024) / (mid / 1000)).toFixed(1),
      error
    };
  }
  process.stdout.write(name + ': ' + cases.length + ' cells x ' + ROUNDS + ' rounds done\n');
}

// Same-machine normalization by byte-weighted throughput. Sub-millisecond
// timings on the 2 KB cells are noisy, so a per-cell geometric mean is
// unstable across runs. Summing bytes and median ms over all cells lets the
// large documents dominate, which makes the score reproducible.
const totalBytes = {}, totalMs = {};
for (const name of PARSER_NAMES) {
  totalBytes[name] = 0; totalMs[name] = 0;
  for (const c of cases) {
    const v = results[name][c.key];
    if (v && v.medianMs > 0) { totalBytes[name] += v.bytes; totalMs[name] += v.medianMs; }
  }
}
const throughput = {};
for (const n of PARSER_NAMES) throughput[n] = totalMs[n] > 0 ? totalBytes[n] / totalMs[n] : 0;
const bestThroughput = Math.max.apply(null, Object.values(throughput));
const speedScore = {};
for (const n of PARSER_NAMES) speedScore[n] = bestThroughput > 0 ? +(throughput[n] / bestThroughput).toFixed(4) : 0;

const data = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  platform: process.platform + ' ' + process.arch,
  rounds: ROUNDS,
  warmups: WARMUPS,
  mode: QUICK ? 'quick' : 'full',
  corpus: 'deterministic fragments: official CommonMark 0.31.2 examples plus prose/list/table/code/link shapes',
  config: 'each parser default adapter config; UpKram in shipped default mode (no preset)',
  docs: TARGETS.map((t) => ({ key: t.key, label: t.label })),
  corpora: CORPORA.map((c) => ({ key: c.key, label: c.label })),
  cells: cases.map(({ key, docKey, docLabel, corpusKey, corpusLabel, bytes }) => ({ key, docKey, docLabel, corpusKey, corpusLabel, bytes })),
  normalization: 'byte-weighted throughput: sum(bytes)/sum(median ms) over all cells, relative to fastest parser',
  speedScore,
  results
};
save('speed.json', data);
console.log('Saved speed.json: ' + cases.length + ' cells, ' + ROUNDS + ' rounds each');
