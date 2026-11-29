'use strict';
// Additional-information comparison: feature probes, extra APIs, safety, size.
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');
const { ROOT, PARSERS, PARSER_NAMES, SAFE_RENDER, SAFE_CONFIG, save } = require('./lib');

const probe = (re) => (html) => re.test(String(html));
const features = [
  { key: 'GFM 表格', md: '| a | b |\n|---|---|\n| 1 | 2 |', test: probe(/<table[\s>]/i) },
  { key: '任务列表', md: '- [x] 完成\n- [ ] 待办', test: probe(/checkbox|task-list|data-checked|<input/i) },
  { key: '删除线', md: '~~deleted~~', test: probe(/<(del|s)[\s>]/i) },
  { key: '自动链接', md: '访问 https://example.com 看看', test: probe(/href="https:\/\/example\.com"/i) },
  { key: '脚注', md: '正文[^1]\n\n[^1]: 注释内容', test: probe(/footnote/i) },
  { key: '数学公式', md: '公式 $x^2$ 与 $$y=1$$', test: probe(/math|MathJax|katex/i) },
  { key: '高亮标记', md: '==重点==', test: probe(/<mark[\s>]/i) },
  { key: '提示容器', md: ':::warning\n注意安全\n:::', test: probe(/warning|callout|note/i) },
  { key: '目录 TOC', md: '[TOC]\n\n# 一\n\n# 二', test: probe(/toc|目录/i) },
  { key: '代码块语言类', md: '```js\nlet a=1;\n```', test: probe(/language-js|hljs|"js"/i) },
  { key: '原始 HTML 保留', md: '<div class="raw">hello</div>', test: probe(/<div[^>]*class="raw"/i) },
  { key: '标题锚点 id', md: '# 标题', test: probe(/id="[^"]*"/i) },
  { key: '表情符号 :smile:', md: ':smile:', test: probe(/😄|smile/i) }
];

// Inspect parsed DOM attributes, not raw text: an escaped <script> shown as
// text is safe even though the string "script" still appears in the output.
function analyzeSafety(html) {
  const frag = parse5.parseFragment(String(html == null ? '' : html));
  const flags = { script: false, eventHandler: false, jsLink: false, dataHtml: false };
  (function walk(n) {
    if (n.tagName === 'script') flags.script = true;
    for (const a of (n.attrs || [])) {
      if (/^on/i.test(a.name)) flags.eventHandler = true;
      if (a.name === 'href' && /^\s*javascript:/i.test(a.value)) flags.jsLink = true;
      if ((a.name === 'src' || a.name === 'href') && /^\s*data:text\/html/i.test(a.value)) flags.dataHtml = true;
    }
    (n.childNodes || []).forEach(walk);
  })(frag);
  return flags;
}
const safety = [
  { key: '内联 script 过滤', md: '<script>alert(1)</script>', pass: (f) => !f.script },
  { key: '事件处理器过滤', md: '<img src=x onerror=alert(1)>', pass: (f) => !f.eventHandler },
  { key: 'javascript: 链接过滤', md: '[click](javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: 'data: 图片过滤', md: '![x](data:text/html;base64,PHNjcmlwdD4=)', pass: (f) => !f.dataHtml }
];

const oldWarn = console.warn;
console.warn = () => {};

const featureMatrix = {}, safetyMatrix = {}, errors = {};
for (const name of PARSER_NAMES) {
  featureMatrix[name] = {}; safetyMatrix[name] = {}; errors[name] = [];
  for (const f of features) {
    try { featureMatrix[name][f.key] = f.test(PARSERS[name].render(f.md)); }
    catch (e) { featureMatrix[name][f.key] = false; errors[name].push(f.key + ': ' + e.message); }
  }
  for (const s of safety) {
    try { safetyMatrix[name][s.key] = s.pass(analyzeSafety(SAFE_RENDER[name](s.md))); }
    catch (e) { safetyMatrix[name][s.key] = false; errors[name].push(s.key + ': ' + e.message); }
  }
}
console.warn = oldWarn;

function dirSize(p) {
  if (!fs.existsSync(p)) return 0;
  const st = fs.statSync(p);
  if (st.isFile()) return st.size;
  return fs.readdirSync(p, { withFileTypes: true }).reduce((a, e) => a + dirSize(path.join(p, e.name)), 0);
}
const sizes = {};
for (const name of PARSER_NAMES) {
  const pkg = name === 'UpKram' ? null : path.join(ROOT, 'node_modules', name);
  sizes[name] = {
    installedKB: name === 'UpKram'
      ? +(dirSize(path.join(ROOT, 'upkram-all.js')) / 1024).toFixed(1)
      : +(dirSize(pkg) / 1024).toFixed(1),
    deps: name === 'UpKram' ? 0 : Object.keys(require(path.join(pkg, 'package.json')).dependencies || {}).length
  };
}
sizes.UpKram = {
  installedKB: +((dirSize(path.join(ROOT, 'upkram-all.js')) + dirSize(path.join(ROOT, 'upkram-ni.js')) + dirSize(path.join(ROOT, 'upkram-all.css'))) / 1024).toFixed(1),
  deps: 0, note: 'all.js + ni.js + css（三文件合计）'
};

// UpKram-specific extra APIs, exercised on real inputs.
const UpKram = require(path.join(ROOT, 'upkram-all.js'));
const metaDoc = ':::meta\ntitle: 测试\nauthor: cuizi\n:::\n\n# 正文';
const warnDoc = ':::warning\n未闭合';
const upExtras = {
  exportedApi: Object.keys(UpKram),
  metaWithDirective: UpKram.renderMarkdownWithMeta(metaDoc).meta,
  metaWithFrontMatter: UpKram.renderMarkdownWithMeta('---\ntitle: T\n---\n\n# H').meta,
  warningsMetaDirective: UpKram.validate(metaDoc),
  warningsUnclosed: UpKram.validate(warnDoc),
  wordCount: UpKram.countWords('中文 hello world **bold**'),
  plainText: UpKram.markdownToPlainText('# 标题\n\n**粗体** 文本'),
  rendererCount: +(fs.readFileSync(path.join(ROOT, 'upkram-all.js'), 'utf8').match(/RENDERERS\.[A-Za-z0-9_]+=/g) || []).length
};

const apiMatrix = {
  UpKram: { render: true, ast: false, tokens: false, validate: true, wordCount: true, plainText: true, meta: true, plugins: false, browserWidgets: true },
  'markdown-it': { render: true, ast: true, tokens: true, validate: false, wordCount: false, plainText: false, meta: false, plugins: true, browserWidgets: false },
  marked: { render: true, ast: true, tokens: true, validate: false, wordCount: false, plainText: false, meta: false, plugins: true, browserWidgets: false },
  commonmark: { render: true, ast: true, tokens: false, validate: false, wordCount: false, plainText: false, meta: false, plugins: false, browserWidgets: false },
  micromark: { render: true, ast: true, tokens: true, validate: false, wordCount: false, plainText: false, meta: false, plugins: false, browserWidgets: false },
  showdown: { render: true, ast: false, tokens: false, validate: false, wordCount: false, plainText: false, meta: false, plugins: true, browserWidgets: false }
};

const p = save('extra.json', {
  generatedAt: new Date().toISOString(),
  features, safety, featureMatrix, safetyMatrix, safeConfig: SAFE_CONFIG,
  sizes, apiMatrix, upExtras, errors,
  versions: Object.fromEntries(PARSER_NAMES.map((n) => [n, PARSERS[n].version]))
});
console.log('Saved', p);
console.log('Features:', features.map((f) => f.key).join(', '));
for (const name of PARSER_NAMES) {
  console.log(`${name.padEnd(16)} features ${Object.values(featureMatrix[name]).filter(Boolean).length}/${features.length}  safety ${Object.values(safetyMatrix[name]).filter(Boolean).length}/${safety.length}  size ${sizes[name].installedKB}KB`);
}
console.log('UpKram meta (:::meta):', JSON.stringify(upExtras.metaWithDirective));
console.log('UpKram meta warnings:', JSON.stringify(upExtras.warningsMetaDirective));
console.log('UpKram renderers:', upExtras.rendererCount);
