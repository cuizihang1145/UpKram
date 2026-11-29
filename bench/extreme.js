'use strict';
// Extreme-input robustness + rendering speed benchmarks.
// Each measurement runs in a worker thread with a hard timeout so a
// pathological parser cannot stall the whole suite.
const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');
const { ROOT, PARSERS, PARSER_NAMES, save } = require('./lib');

function run(task, parser, md, iterations, timeout) {
  return new Promise((resolve) => {
    const w = new Worker(path.join(__dirname, 'worker.js'), {
      workerData: { task, parser, md, iterations }
    });
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      w.terminate().catch(() => {});
      resolve(v);
    };
    const timer = setTimeout(() => finish({ ok: false, timeout: true }), timeout);
    w.on('message', finish);
    w.on('error', (e) => finish({ ok: false, error: e.message }));
    w.on('exit', (code) => { if (!settled) finish({ ok: false, error: 'worker exit ' + code }); });
  });
}

const cases = [
  { name: '空输入', md: '' },
  { name: '单字符', md: 'a' },
  { name: '10 万字符单行', md: 'a'.repeat(100000) },
  {
    name: '1 万段落混合文档 (~400KB)',
    md: Array.from({ length: 10000 }, (_, i) =>
      `## 标题${i}\n\n这是第${i}段文本，包含 **粗体**、*斜体*、[链接](https://example.com/${i}) 和 \`code\` 以及 ~~删除~~。\n`).join('\n')
  },
  { name: '200 层嵌套引用', md: '> '.repeat(200) + 'deep' },
  { name: '200 层嵌套列表', md: Array.from({ length: 200 }, (_, i) => '  '.repeat(i) + '- item' + i).join('\n') },
  {
    name: '500 个代码块',
    md: Array.from({ length: 500 }, (_, i) => '```js\nconst x' + i + ' = ' + i + ';\n```').join('\n\n')
  },
  {
    name: '5000 个内联链接',
    md: Array.from({ length: 5000 }, (_, i) => `[link${i}](https://e.com/${i})`).join(' ')
  },
  {
    name: '1000 行 × 20 列表格',
    md: '|' + Array.from({ length: 20 }, (_, i) => ' H' + i + ' ').join('|') + '|\n|' + Array.from({ length: 20 }, () => '---').join('|') + '|\n' +
      Array.from({ length: 1000 }, (_, r) => '|' + Array.from({ length: 20 }, (_, c) => ` r${r}c${c} `).join('|') + '|').join('\n')
  },
  { name: '5000 个未闭合强调符', md: '**'.repeat(5000) + 'x' },
  { name: '5000 个未闭合左方括号', md: '['.repeat(5000) + 'x' },
  {
    name: 'Unicode / Emoji / RTL 混合',
    md: ['中文标题 😀🎯🚀 **粗体**',
      'مرحبا بالعالم שלום עולם こんにちは 안녕하세요',
      'e\u0301 combining marks ẞ Æ œ ﬁ逆境_seq',
      ':smile: :rocket: [链接](https://例子.测试/路径)'].join('\n\n')
  },
  {
    name: 'XSS 注入样本',
    md: '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))\n\n<script src="https://evil.test/x.js"></script>'
  }
];

const speedDocs = [
  {
    name: '小型文档 (1.5KB)', iterations: 100,
    md: fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').repeat(4) +
      '\n\n## 示例\n\n' + Array.from({ length: 12 }, (_, i) =>
      `- 项目 ${i}: **重点** 与 [链接](https://example.com/${i})，还有 \`code\`。`).join('\n')
  },
  {
    name: '中型文档 (~40KB)', iterations: 20,
    md: Array.from({ length: 500 }, (_, i) =>
      `## 章节 ${i}\n\n这是一段包含 **加粗**、*斜体*、~~删除~~、[链接](https://e.com/${i})、\`行内代码\` 的正文。\n\n\`\`\`js\nfunction f${i}(x) { return x * ${i}; }\n\`\`\`\n\n| a | b |\n|---|---|\n| ${i} | ${i + 1} |\n`).join('\n')
  },
  {
    name: '大型文档 (~400KB)', iterations: 3,
    md: Array.from({ length: 5000 }, (_, i) =>
      `## 章节 ${i}\n\n普通正文文本 **加粗** [链接](https://e.com/${i}) \`code\`。\n\n- 项目 A\n- 项目 B\n`).join('\n')
  }
];

(async () => {
  const extreme = {};
  console.log('=== Extreme input robustness ===');
  for (const c of cases) {
    extreme[c.name] = { sizeKB: +(Buffer.byteLength(c.md) / 1024).toFixed(1), parsers: {} };
    for (const name of PARSER_NAMES) {
      const r = await run('render', name, c.md, 0, 20000);
      extreme[c.name].parsers[name] = r.ok
        ? { ok: true, ms: +r.ms.toFixed(2), outKB: +(r.len / 1024).toFixed(1), textKB: +(r.textLen / 1024).toFixed(1), unsafe: r.unsafe, hash: r.hash }
        : { ok: false, timeout: !!r.timeout, error: r.error || null };
    }
    const flags = PARSER_NAMES.map((n) => {
      const v = extreme[c.name].parsers[n];
      return n + ':' + (v.ok ? v.ms.toFixed(0) + 'ms' : (v.timeout ? 'TIMEOUT' : 'ERR'));
    }).join('  ');
    console.log(`  ${c.name.padEnd(24)} ${flags}`);
  }

  console.log('=== Determinism (same input rendered twice) ===');
  const determinism = {};
  const sample = speedDocs[0].md;
  for (const name of PARSER_NAMES) {
    const r = await run('render2', name, sample, 0, 30000);
    determinism[name] = r.ok ? { deterministic: r.deterministic } : { error: r.error || 'timeout' };
    console.log(`  ${name.padEnd(16)} ${determinism[name].deterministic === undefined ? determinism[name].error : determinism[name].deterministic}`);
  }

  console.log('=== Speed benchmark ===');
  const speed = {};
  for (const d of speedDocs) {
    speed[d.name] = { sizeKB: +(Buffer.byteLength(d.md) / 1024).toFixed(1), iterations: d.iterations, parsers: {} };
    for (const name of PARSER_NAMES) {
      const r = await run('bench', name, d.md, d.iterations, 180000);
      speed[d.name].parsers[name] = r.ok
        ? { ok: true, totalMs: +r.totalMs.toFixed(1), msPerDoc: +r.msPerDoc.toFixed(3), docsPerSec: +r.docsPerSec.toFixed(2), heapDeltaMB: +r.heapDeltaMB.toFixed(2) }
        : { ok: false, timeout: !!r.timeout, error: r.error || null };
      const v = speed[d.name].parsers[name];
      console.log(`  ${d.name.padEnd(20)} ${name.padEnd(16)} ${v.ok ? v.msPerDoc.toFixed(2) + ' ms/doc, ' + v.docsPerSec.toFixed(1) + ' docs/s, heap +' + v.heapDeltaMB.toFixed(1) + 'MB' : (v.timeout ? 'TIMEOUT' : 'ERR ' + v.error)}`);
    }
  }

  const p = save('extreme.json', {
    generatedAt: new Date().toISOString(),
    cases: extreme, determinism, speed
  });
  console.log('Saved', p);
})();
