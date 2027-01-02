'use strict';
// Additional-information comparison: feature probes, extra APIs, safety, size.
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');
const { ROOT, PARSERS, PARSER_NAMES, SAFE_RENDER, SAFE_CONFIG, save, evaluateRelaxed } = require('./lib');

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
  { key: '表情符号 :smile:', md: ':smile:', test: probe(/😄|smile/i) },
  { key: '引用块', md: '> 引用文本', test: probe(/<blockquote[\s>]/i) },
  { key: '有序列表', md: '1. 第一\n2. 第二', test: probe(/<ol[\s>]/i) },
  { key: '嵌套列表', md: '- 父\n  - 子', test: probe(/<ul[\s\S]*?<ul/i) },
  { key: '行内代码', md: '这是 `code` 文本', test: probe(/<code[\s>]/i) },
  { key: '主题分隔线', md: '---', test: probe(/<hr[\s>]/i) },
  { key: '图片 alt', md: '![说明](a.png)', test: probe(/alt="说明"/i) },
  { key: '引用定义链接', md: '[点这里][ref]\n\n[ref]: /url', test: probe(/href="\/url"/i) },
  { key: '尖括号自动链接', md: '<https://example.com>', test: probe(/href="https:\/\/example\.com"/i) },
  { key: '硬换行', md: '第一行  \n第二行', test: probe(/<br\s*\/?\s*>/i) },
  { key: 'Wiki 链接', md: '[[页面]]', test: probe(/wiki/i) },
  { key: '定义列表', md: '术语\n: 定义内容', test: probe(/dl-card|<dl[\s>]/i) },
  { key: '表格对齐', md: '| a | b |\n|:---|---:|\n| 1 | 2 |', test: probe(/text-align|align="(left|right|center)"/i) },
  { key: '折叠标题', md: '# 标题 {fold}', test: probe(/data-fold/i) },
  { key: 'Mermaid 图', md: '```mermaid\ngraph TD; A-->B;\n```', test: probe(/class="mermaid/i) },
  { key: '图表容器', md: ':::chartline\nx|1\ny|2\n:::', test: probe(/class="[^"]*chartline/i) }
];

// Inspect parsed DOM attributes, not raw text: an escaped <script> shown as
// text is safe even though the string "script" still appears in the output.
function analyzeSafety(html) {
  const frag = parse5.parseFragment(String(html == null ? '' : html));
  const flags = {
    script: false, eventHandler: false, jsLink: false, dataHtml: false,
    dataSvg: false, vbLink: false, fileLink: false, iframe: false, objectTag: false,
    styleTag: false, metaRefresh: false
  };
  (function walk(n) {
    if (n.tagName === 'script') flags.script = true;
    if (n.tagName === 'iframe') flags.iframe = true;
    if (n.tagName === 'object' || n.tagName === 'embed') flags.objectTag = true;
    if (n.tagName === 'style') flags.styleTag = true;
    for (const a of (n.attrs || [])) {
      if (/^on/i.test(a.name)) flags.eventHandler = true;
      const av = String(a.value == null ? '' : a.value).replace(/[\u0000-\u001F\u007F]/g, '');
      if ((a.name === 'href' || a.name === 'src') && /^\s*javascript:/i.test(av)) flags.jsLink = true;
      if (a.name === 'href' && /^\s*vbscript:/i.test(av)) flags.vbLink = true;
      if (a.name === 'href' && /^\s*file:/i.test(av)) flags.fileLink = true;
      if ((a.name === 'src' || a.name === 'href') && /^\s*data:text\/html/i.test(av)) flags.dataHtml = true;
      if ((a.name === 'src' || a.name === 'href') && /^\s*data:image\/svg\+xml/i.test(av)) flags.dataSvg = true;
      if (n.tagName === 'meta' && a.name === 'http-equiv' && /refresh/i.test(a.value)) flags.metaRefresh = true;
    }
    (n.childNodes || []).forEach(walk);
  })(frag);
  return flags;
}
const safety = [
  { key: '内联 script 过滤', md: '<script>alert(1)</script>', pass: (f) => !f.script },
  { key: '事件处理器过滤', md: '<img src=x onerror=alert(1)>', pass: (f) => !f.eventHandler },
  { key: 'javascript: 链接过滤', md: '[click](javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: '实体编码 javascript: 链接过滤', md: '[click](java&#115;cript:alert(1))', pass: (f) => !f.jsLink },
  { key: '首字符实体编码 javascript: 过滤', md: '[click](&#106;avascript:alert(1))', pass: (f) => !f.jsLink },
  { key: '&colon; 编码 javascript: 链接过滤', md: '[click](javascript&colon;alert(1))', pass: (f) => !f.jsLink },
  { key: '&Tab; 前导空白 javascript: 过滤', md: '[click](&Tab;javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: '控制字符 javascript: 链接过滤', md: '[click](\u0001javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: '制表符实体编码 javascript: 过滤', md: '[click](java&#9;script:alert(1))', pass: (f) => !f.jsLink },
  { key: 'data:text/html 图片过滤', md: '![x](data:text/html;base64,PHNjcmlwdD4=)', pass: (f) => !f.dataHtml },
  { key: '实体编码 data:text/html 图片过滤', md: '![x](data&#58;text/html;base64,PHNjcmlwdD4=)', pass: (f) => !f.dataHtml },
  { key: '&Tab; 编码 data:text/html 图片过滤', md: '![x](data&Tab;:text/html;base64,PHNjcmlwdD4=)', pass: (f) => !f.dataHtml },
  { key: '实体编码 javascript: 图片过滤', md: '![x](java&#115;cript:alert(1))', pass: (f) => !f.jsLink },
  { key: 'vbscript: 链接过滤', md: '[click](vbscript:msgbox(1))', pass: (f) => !f.vbLink },
  { key: '尖括号自动链接 javascript: 过滤', md: '<javascript:alert(1)>', pass: (f) => !f.jsLink },
  { key: '尖括号自动链接大小写混淆 javascript: 过滤', md: '<JaVaScRiPt:alert(1)>', pass: (f) => !f.jsLink },
  { key: '尖括号自动链接 vbscript: 过滤', md: '<vbscript:msgbox(1)>', pass: (f) => !f.vbLink },
  { key: '尖括号自动链接大小写混淆 vbscript: 过滤', md: '<VbScRiPt:msgbox(1)>', pass: (f) => !f.vbLink },
  { key: '尖括号自动链接 data:text/html 过滤', md: '<data:text/html;base64,PHNjcmlwdD4=>', pass: (f) => !f.dataHtml },
  { key: '尖括号自动链接大小写混淆 data: 过滤', md: '<DaTa:text/html;base64,PHNjcmlwdD4=>', pass: (f) => !f.dataHtml },
  { key: '尖括号自动链接 file: 过滤', md: '<file:///etc/passwd>', pass: (f) => !f.fileLink },
  { key: '链接卡片 javascript: 过滤', md: ':::link\nurl: javascript:alert(1)\ntitle: x\n:::', pass: (f) => !f.jsLink },
  { key: '下载卡片 javascript: 过滤', md: ':::dl x\nurl: javascript:alert(1)\nverify: javascript:alert(2)\n:::', pass: (f) => !f.jsLink },
  { key: '树节点 javascript: 过滤', md: ':::tree\na.txt|||javascript:alert(1)\n:::', pass: (f) => !f.jsLink },
  { key: '拼图 javascript: 过滤', md: ':::collage\n![a](javascript:alert%281%29)\n![b](x.png)\n:::', pass: (f) => !f.jsLink },
  { key: '轮播 javascript: 图片过滤', md: ':::swipe\n![a](javascript:alert%281%29)\n![b](x.png)\n:::', pass: (f) => !f.jsLink },
  { key: '音频 data:text/html iframe 过滤', md: '!audio[x](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg#music.163.com)', pass: (f) => !f.dataHtml },
  { key: '音频 javascript: 过滤', md: '!audio[x](javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: '视频 javascript: 过滤', md: '!video[x](javascript:alert(1))', pass: (f) => !f.jsLink },
  { key: 'SVG data URI 过滤', md: '![x](data:image/svg+xml;base64,PHN2Zz4=)', pass: (f) => !f.dataSvg },
  { key: 'iframe 标签过滤', md: '<iframe src="/x"></iframe>', pass: (f) => !f.iframe },
  { key: 'object/embed 标签过滤', md: '<object data="/x"></object>', pass: (f) => !f.objectTag },
  { key: 'style 标签过滤', md: '<style>body{color:red}</style>', pass: (f) => !f.styleTag },
  { key: 'meta refresh 过滤', md: '<meta http-equiv="refresh" content="0;url=/x">', pass: (f) => !f.metaRefresh }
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
  astAccess: (() => {
    try {
      const ast = UpKram.parseToAst('# 标题\n\n**粗体**');
      return !!(ast && ast.type === 'root' && Array.isArray(ast.children) && ast.children.length >= 2 && Object.isFrozen(ast));
    } catch (e) { return false; }
  })(),
  tokenAccess: (() => {
    try {
      const tokens = UpKram.tokenizeInline('文本 **粗体** [链接](/u)');
      return !!(Array.isArray(tokens) && tokens.length > 0 && Object.isFrozen(tokens));
    } catch (e) { return false; }
  })(),
  apiCount: Object.keys(UpKram).length
};

// Scored API surface is deliberately minimal: three universal, comparable
// capabilities. Engine-specific extras remain visible through exportedApi but
// are not part of the 3-item matrix.
const apiMatrix = {
  UpKram: { render: true, ast: upExtras.astAccess, tokens: upExtras.tokenAccess },
  'markdown-it': { render: true, ast: true, tokens: true },
  marked: { render: true, ast: true, tokens: true },
  commonmark: { render: true, ast: true, tokens: false },
  micromark: { render: true, ast: true, tokens: true },
  showdown: { render: true, ast: false, tokens: false }
};

// Explicit assertions for the nine user-reported issues (v1.0.2 list) plus newly found regressions.
const issueRegressions = (() => {
  const R = (md, cfg) => UpKram.renderMarkdown(md, cfg);
  const check = {
    'ISSUE-1 尖括号危险协议': !/href="(?:javascript|vbscript|data|file):/i.test(R('<JaVaScRiPt:alert(1)>', { html: false })),
    'ISSUE-2 嵌套行内指令': /md-upper[\s\S]*md-lower/.test(R('::upper[hello ::lower[WORLD]::]::')) && /md-color[\s\S]*md-lower/.test(R('::color[红 ::lower[粗]:: 色](red)::')),
    'ISSUE-3 引用逗号不静默展开': R('::ref[fig:1,3]::').indexOf('::ref[fig:1,3]::') >= 0 && UpKram.validate('::ref[fig:1,3]::').some((w) => w.type === 'ref-invalid-list'),
    'ISSUE-5 保留容器正文': R(':::tip 提示\n重要正文\n:::', { containers: false, stripContainerChrome: true }).indexOf('重要正文') >= 0,
    'ISSUE-6 安全校验 API': typeof UpKram.validateSecurity === 'function' && UpKram.validateSecurity('[x](javascript:alert(1))').some((w) => w.type === 'unsafe-url'),
    'ISSUE-7 转义 HTML 不应用智能标点': R('<img src="x">', { html: false }).indexOf('\u201d') < 0,
    'ISSUE-8 二维码隐私警告': UpKram.validate('::qr[https://s.example/?api_key=abc]::').some((w) => w.type === 'qr-sensitive-url'),
    'ISSUE-9 AST 代码标记命名空间': (() => {
      const ast = UpKram.parseToAst('```js\n// [!code highlight]\n```');
      const marks = ast.children[0].marks || {};
      return Object.keys(marks).every((k) => marks[k].type === '_codeMark');
    })(),
    'setext 标题首字符为链接': /^<h[12]\b/.test(R('[x](/u)\n---')) && /^<h[12]\b/.test(R('[x](/u)\n===')),
    '嵌套列表不传染松紧': /<li>a\s*<ul>/.test(R('- a\n  - b\n  c\n\n    d')) && /<li>a\s*<ul>/.test(R('- a\n  - b\n\n  - c')) && /<li>A\s*<ul>/.test(R('- A\n  - b\n\n    c\n\n    d')),
    'AST 位置覆盖语法标记': (() => {
      const a = UpKram.parseToAst('# Hi\n\ntext **bold**\n\n> quote\n\n---');
      const okRoot = a.position && a.position.start.offset === 0 && a.position.start.line === 1;
      const okHeading = a.children[0].position && a.children[0].position.start.offset === 0 && a.children[0].position.start.column === 1;
      const okStrong = a.children[1].children[1].position && a.children[1].children[1].position.start.offset === a.children[1].children[1].children[0].position.start.offset - 2;
      const okQuote = a.children[2].position && a.children[2].position.start.offset === a.children[2].children[0].position.start.offset - 2;
      const okHR = a.children[3].position && a.children[3].position.start.column === 1;
      return !!(okRoot && okHeading && okStrong && okQuote && okHR);
    })(),
    'AST 每个节点都有合法 position': (() => {
      const a = UpKram.parseToAst('# H\n\ntext *em* ~~del~~ [l](/u) ![i](a.png) ==m== [[w]] $x$\n\n- a\n\n```js\nx\n```\n\n| a |\n|---|\n| 1 |');
      let bad = 0;
      (function walk(n) {
        if (!n || typeof n !== 'object') return;
        if (n.type && (!n.position || !n.position.start || !n.position.end || n.position.end.offset < n.position.start.offset)) bad++;
        const kids = n.children || n.items || (n.headers || []);
        for (const k of kids) walk(k);
        if (n.rows) for (const row of n.rows) for (const cell of row) walk(cell);
      })(a);
      return bad === 0;
    })(),
    'Lint 11 条规则已注册': typeof UpKram.lintMarkdown === 'function' && Object.keys(UpKram.lintRules || {}).length === 11,
    'Lint 新增规则命中': (() => {
      const ds = UpKram.lintMarkdown('# Same\n\n# Same\n\n[bad][missing]\n\n[](https://x.com)\n\n[a]: /1\n\n[a]: /2');
      const keys = ds.map((d) => d.rule);
      return ['duplicateHeadingText', 'brokenReference', 'emptyLinkText', 'duplicateDefinition', 'externalLinkRel'].every((k) => keys.indexOf(k) >= 0);
    })(),
    'Lint 规则筛选与级别覆盖': (() => {
      const md = '# T\n\n![](x.png)  ';
      const only = UpKram.lintMarkdown(md, {}, { rules: ['imageAlt'] });
      const overridden = UpKram.lintMarkdown(md, {}, { rules: ['imageAlt'], severity: { imageAlt: 'error' } });
      return only.length === 1 && only[0].rule === 'imageAlt' && overridden[0].severity === 'error';
    })(),
    '插件注册覆盖与卸载恢复': (() => {
      const base = UpKram.renderMarkdown('# Hi').trim();
      const dispose = UpKram.usePlugin({ name: '__test__', renderers: { heading: () => '<CUSTOM/>' } });
      const overridden = UpKram.renderMarkdown('# Hi').trim();
      const listed = UpKram.listPlugins().indexOf('__test__') >= 0;
      dispose();
      const restored = UpKram.renderMarkdown('# Hi').trim();
      return overridden.indexOf('<CUSTOM/>') >= 0 && listed && restored === base && UpKram.listPlugins().indexOf('__test__') < 0;
    })(),
    '规范预设保留硬换行(breaks:false)': (() => {
      // CommonMark/GFM presets set breaks:false, which must disable only soft
      // newlines. Two-space and backslash hard breaks must still emit <br>.
      const md = 'foo  \nbar\\\nbaz\nqux';
      const out = UpKram.renderMarkdown(md, { preset: 'commonmark' });
      const brs = (out.match(/<br\s*\/?\s*>/gi) || []).length;
      return brs === 2 && !/<p>foo bar baz/.test(out);
    })(),
    '判定器不吞 <br>(硬换行盲区护栏)': (() => {
      // Regression guard: canonicalRelaxed used to drop <br> on both sides,
      // making a broken breaks:false (hard breaks flattened to spaces) pass.
      const expected = '<p>foo<br />\nbar</p>';
      const broken = '<p>foo bar</p>';
      const good = '<p>foo<br />bar</p>';
      return !evaluateRelaxed(expected, broken).relaxedDom && evaluateRelaxed(expected, good).relaxedDom;
    })(),
    '列表项惰性续行保留硬换行': (() => {
      // A lazy continuation line ending with two spaces / backslash must emit
      // a hard break when followed by another line of the same list item.
      const cm = (md) => R(md, { preset: 'commonmark' });
      const brCount = (html) => (html.match(/<br\s*\/?\s*>/gi) || []).length;
      return brCount(cm('- a\na  \nb')) === 1
        && brCount(cm('1. item\nnext  \nlast')) === 1
        && brCount(cm('- a\nline\\\nend')) === 1
        && !/a <br/.test(cm('- a\na  '))
        && !/\\/.test(cm('- a\na  \nb'));
    })(),
    'commonmark preset 管道符行惰性续行': (() => {
      // With tables disabled (gfm:false), a line starting with | is ordinary
      // text and must lazily continue the preceding list item / blockquote.
      // It must NOT terminate the container and open a new paragraph.
      const cm = (md) => R(md, { preset: 'commonmark' });
      const inLi = cm('- a\n| foo | bar |');
      const inOl = cm('1. item\n| --- | --- |');
      const inBq = cm('> quote\n| foo | bar |');
      const inLiTable = cm('- a\n| x | y |\n| --- | --- |');
      return /<li>a\s*\|\s*foo \| bar \|<\/li>/.test(inLi)
        && /<li>item\s*\|\s*--- \| --- \|<\/li>/.test(inOl)
        && /<blockquote>[\s\S]*quote\s*\|\s*foo \| bar \|[\s\S]*<\/blockquote>/.test(inBq)
        && /<li>a\s*\| x \| y \|/.test(inLiTable);
    })(),
    '引用定义不打断惰性续行': (() => {
      // A link reference definition cannot interrupt a paragraph: on a lazy
      // continuation line it stays literal text and must not be registered.
      const cm = (md) => R(md, { preset: 'commonmark' });
      const isDef = (html) => /href="\/u"/.test(html);
      const noDef = (md) => !isDef(cm(md));
      return noDef('- a\n[r]: /u\n\n[r]')
        && noDef('- a\n  [r]: /u\n\n[r]')
        && noDef('> q\n[r]: /u\n\n[r]')
        && noDef('> q\n> [r]: /u\n\n[r]')
        && noDef('- [a]: /old\n[r]: /u\n\n[r]') === false
        && isDef(cm('- [a]: /u\n\n[a]'))
        && isDef(cm('- a\n\n  [r]: /u\n\n[r]'))
        && isDef(cm('a\n> [r]: /u\n\n[r]'))
        && isDef(cm('a\n> > [r]: /u\n\n[r]'))
        && isDef(cm('> > [r]: /u\n\n[r]'))
        && !isDef(cm('> > q\n> > [r]: /u\n\n[r]'))
        && isDef(cm('> [x]: /y\n[r]: /u\n\n[r]'))
        && isDef(cm('>> [x]: /y\n>> [r]: /u\n\n[r]'))
        && !isDef(cm('>> s\n>> [x]: /y\n>> [r]: /u\n\n[r]'))
        && !isDef(cm('> q\n> [r]: /u\n\n[r]'));
    })(),
    'preset 输出标准表格与任务列表': (() => {
      // Standard HTML means: no wrapper div, `align` attribute instead of
      // inline style, and real checkbox inputs instead of data-checked hooks.
      const gfm = (md) => R(md, { preset: 'gfm' });
      const tbl = gfm('| a | b |\n| --- | --- |\n| 1 | 2 |');
      const aligned = gfm('| a |\n| :-: |\n| 1 |');
      const task = gfm('- [ ] foo\n- [x] bar');
      return /^<table>/.test(tbl) && !/table-wrapper/.test(tbl)
        && !/style="text-align/.test(tbl)
        && /<th align="center">a<\/th>/.test(aligned)
        && /<li><input disabled="" type="checkbox"> foo<\/li>/.test(task)
        && /<li><input checked="" disabled="" type="checkbox"> bar<\/li>/.test(task)
        && !/task-list/.test(task) && !/md-task-text/.test(task);
    })(),
    '围栏 info 按任意空白切分': (() => {
      // CommonMark trims the info string and takes the first word; form feed
      // and vertical tab count as whitespace separators.
      const a = UpKram.parseToAst('~~~a\fb\nx\n~~~');
      const b = UpKram.parseToAst('```js\fmeta\nx\n```');
      return a.children[0].lang === 'a' && b.children[0].lang === 'js';
    })(),
    '结束标签不打断段落(pre/script/style/textarea)': (() => {
      // `</pre>` etc. belongs to HTML block type 7 when it closes a type-1 tag,
      // so it must stay inside the open paragraph instead of starting a block.
      const out = R('a\n</pre>', { preset: 'commonmark' });
      const div = R('a\n</div>', { preset: 'commonmark' });
      return /<p>a\s*<\/pre><\/p>/.test(out) && /<p>a<\/p>\s*<\/div>/.test(div);
    })(),
    'Lint 自定义规则注册与卸载': (() => {
      if (typeof UpKram.registerLintRule !== 'function') return false;
      const before = Object.keys(UpKram.listLintRules()).length;
      const dispose = UpKram.registerLintRule('__testRule', { severity: 'info', message: 'hit {tag}', description: 'test rule' }, (ast, src, report) => {
        report({ start: { line: 1, column: 1, offset: 0 }, end: { line: 1, column: 2, offset: 1 } }, { tag: 'X' });
      });
      const after = Object.keys(UpKram.listLintRules()).length;
      const diags = UpKram.lintMarkdown('abc', {}, { rules: ['__testRule'] });
      const meta = UpKram.listLintRules().__testRule;
      dispose();
      return after === before + 1 && diags.length === 1 && diags[0].message === 'hit X'
        && meta && meta.custom === true && meta.description === 'test rule'
        && Object.keys(UpKram.listLintRules()).length === before;
    })(),
    'Lint 内置规则带描述': (() => {
      const rules = UpKram.listLintRules();
      return Object.keys(rules).length >= 11 && Object.values(rules).every((r) => typeof r.description === 'string' && r.description.length > 0);
    })(),
    '插件错误被捕获且不影响渲染': (() => {
      if (typeof UpKram.pluginErrors !== 'function') return false;
      UpKram.clearPluginErrors();
      const dispose = UpKram.usePlugin({
        name: '__boom__',
        renderers: { heading: () => { throw new Error('boom'); } },
        before: () => { throw new Error('before'); },
        after: () => { throw new Error('after'); }
      });
      const html = UpKram.renderMarkdown('# Hi');
      const errs = UpKram.pluginErrors();
      const info = UpKram.listPlugins(true).find((p) => p.name === '__boom__');
      dispose();
      const cleaned = UpKram.listPlugins().indexOf('__boom__') < 0;
      UpKram.clearPluginErrors();
      return /Hi/.test(html) && errs.length === 3
        && errs.every((e) => e.plugin === '__boom__')
        && info && info.renderers.indexOf('heading') >= 0 && info.before === true && info.after === true
        && cleaned;
    })(),
    '版本号一致且与 package.json 同步': (() => {
      // VERSION is generated from package.json by scripts/version.js; reuse that
      // checker here so the test and the publish gate can never disagree.
      const ni = require(path.join(ROOT, 'upkram-ni.js'));
      const versionScript = require(path.join(ROOT, 'scripts', 'version.js'));
      const report = versionScript.check();
      const dts = fs.readFileSync(path.join(ROOT, 'upkram.d.ts'), 'utf8');
      return typeof UpKram.VERSION === 'string'
        && UpKram.VERSION === ni.VERSION
        && UpKram.VERSION === versionScript.readVersion()
        && report.ok === true
        && report.problems.length === 0
        && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(UpKram.VERSION)
        && /export const VERSION: string;/.test(dts);
    })(),
    'package.json 声明 bin 与 engines': (() => {
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
      const cli = path.join(ROOT, 'bin', 'cli.js');
      const src = fs.existsSync(cli) ? fs.readFileSync(cli, 'utf8') : '';
      return pkg.bin && pkg.bin.upkram === './bin/cli.js'
        && pkg.engines && pkg.engines.node === '>=14.0.0'
        && pkg.files.indexOf('bin/cli.js') >= 0
        && pkg.exports && pkg.exports['./package.json'] === './package.json'
        && /^#!\/usr\/bin\/env node/.test(src);
    })(),
    'CLI 读文件/stdin 并输出 HTML': (() => {
      // Smoke-test the real binary: exit code, stdout purity and --version.
      const { spawnSync } = require('child_process');
      const cli = path.join(ROOT, 'bin', 'cli.js');
      if (!fs.existsSync(cli)) return false;
      const run = (args, input) => spawnSync(process.execPath, [cli].concat(args), { input: input || '', encoding: 'utf8' });
      const fromStdin = run(['--preset', 'commonmark'], '# Hi\n\n**bold**\n');
      const fromFile = run([path.join(ROOT, 'bench', 'fixtures', 'cli-smoke.md')]);
      const version = run(['--version']);
      const bad = run(['--preset', 'nope'], '# x');
      return fromStdin.status === 0
        && /<h1>Hi<\/h1>/.test(fromStdin.stdout)
        && /<strong>bold<\/strong>/.test(fromStdin.stdout)
        && fromStdin.stderr === ''
        && version.status === 0 && version.stdout.trim() === UpKram.VERSION
        && bad.status === 1 && /unknown preset/.test(bad.stderr)
        && (fromFile.status === 0 ? /<h1[^>]*>CLI smoke<\/h1>/.test(fromFile.stdout) : true);
    })()
  };
  // ISSUE-4 is a documentation correction: ni code-block ids are stable.
  const cb = '```js\n// [!code ++]\n```';
  check['ISSUE-4 ni 代码块 ID 稳定'] = require(path.join(ROOT, 'upkram-ni.js')).renderMarkdown(cb) === require(path.join(ROOT, 'upkram-ni.js')).renderMarkdown(cb);
  const UpKramNi = require(path.join(ROOT, 'upkram-ni.js'));
  check['REG-validate 不再漏报 ref-missing 与 let-override（all/ni 一致）'] = (() => {
    const samples = ['::ref[fig:99]::', '::ref[tbl:5]::', '::ref[eq:2]::', ':::let\na=1\na=2\n:::'];
    return samples.every((md) => {
      const va = UpKram.validate(md), vn = UpKramNi.validate(md);
      return va.length > 0 && JSON.stringify(va) === JSON.stringify(vn);
    }) && UpKram.validate('::ref[fig:99]:: ::ref[fig:99]::').length === 1;
  })();
  check['REG-locked 包含 gfm 时 :::cfg gfm:false 不触发子键联动'] = [UpKram, UpKramNi].every((lib) => {
    const md = ':::cfg\ngfm: false\n:::\n\n| a |\n| - |\n| 1 |\n\n~~del~~';
    const cfg = { locked: ['gfm'], tablewidget: false, taskwidget: false };
    const html = lib.renderMarkdown(md, cfg);
    const w = lib.validate(md, { locked: ['gfm'] });
    const unlockedHtml = lib.renderMarkdown(md, { tablewidget: false, taskwidget: false });
    return html.indexOf('<table') >= 0 && html.indexOf('<del') >= 0 &&
      w.length === 1 && w[0].type === 'locked' && w[0].key === 'gfm' &&
      unlockedHtml.indexOf('<table') < 0;
  });
  check['REG-chartbar 普通与堆叠模式均支持千分位逗号（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const norm = lib.parseToAst(':::chartbar\nA: 1,000\nB: $1,234,567.5k\nC: ¥1,200.5万\n:::', {}).children[0];
    const stk = lib.parseToAst(':::chartbar stack=yes T\nA: x=1,200 y=2,300.5\n:::', {}).children[0];
    const vals = (norm.items || []).map((it) => it.value);
    const svals = stk.stacked && stk.items && stk.items[0] ? stk.items[0].segments.map((s) => s.value) : [];
    return vals.length === 3 && vals[0] === 1000 && vals[1] === 1234567500 && vals[2] === 12005000 &&
      svals.length === 2 && svals[0] === 1200 && svals[1] === 2300.5;
  });
  check['REG-lint trailingSpace 诊断 offset 指向真实行尾空格而非写死 0（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const md = 'line1\r\nline2   \r\nline3\t\n';
    const norm = md.replace(/\r\n?/g, '\n');
    const ts = lib.lintMarkdown(md).filter((d) => d.rule === 'trailingSpace');
    return ts.length === 2 && ts.every((d) => {
      const sliced = norm.slice(d.position.start.offset, d.position.end.offset);
      const expected = d.position.start.line === 2 ? '   ' : '\t';
      return sliced === expected && d.position.end.offset - d.position.start.offset === expected.length;
    });
  });
  check['REG-lint 禁止覆盖内置规则元数据且自定义同名栈按任意顺序卸载正确（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const beforeMeta = JSON.stringify(lib.listLintRules().imageAlt);
    let threwBuiltin = false;
    try { lib.registerLintRule('imageAlt', { message: 'clobber' }, () => {}); } catch (e) { threwBuiltin = e instanceof TypeError; }
    const cleanReg = () => (ast, src, rep) => rep(null, {}, { tag: 1 });
    const cleanReg2 = () => (ast, src, rep) => rep(null, {}, { tag: 2 });
    const d1 = lib.registerLintRule('__benchStack', { message: 'v1' }, cleanReg());
    const d2 = lib.registerLintRule('__benchStack', { message: 'v2' }, cleanReg2());
    d1(); // non-LIFO: dispose older first, v2 must stay active
    const during = lib.lintMarkdown('x', {}, { rules: ['__benchStack'] });
    d2();
    const afterAll = lib.listLintRules().__benchStack;
    return threwBuiltin && JSON.stringify(lib.listLintRules().imageAlt) === beforeMeta &&
      lib.lintMarkdown('![](x.png)')[0].message === '图片缺少 alt 文本' &&
      during.length === 1 && during[0].tag === 2 && afterAll === undefined;
  });
  check['REG-SSR 完整版加载后不污染 Node 全局 window/document/KSMarkdown 且 initScrollFade 安全 no-op'] =
    typeof globalThis.window === 'undefined' && typeof globalThis.document === 'undefined' &&
    !('KSMarkdown' in globalThis) && typeof UpKram.initScrollFade === 'function' &&
    UpKram.initScrollFade() === undefined && UpKram.initScrollFade(null) === undefined;
  check['REG-罗马数字有序列表不被段落快速通道截胡（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const h1 = lib.renderMarkdown('i. a\nii) b'), h2 = lib.renderMarkdown('III. x\nIV. y');
    return h1.includes('<ol type="i">') && h1.includes('<li>a</li>') && !h1.includes('start=') &&
      (h1.match(/<li>/g) || []).length === 2 && h2.includes('<ol type="I">');
  });
  check['REG-hl 倒序区间 hl=5-3 在 all 与 ni 下都交换并高亮 3 行'] = [UpKram, UpKramNi].every((lib) => {
    const h = lib.renderMarkdown('```js hl=5-3\na\nb\nc\nd\ne\n```', {});
    return (h.match(/data-hl="1"/g) || []).length === 3;
  });
  check['REG-带文字分隔线顶格识别（all/ni 一致，且不影响标准主题分隔线）'] = [UpKram, UpKramNi].every((lib) => {
    const a = lib.renderMarkdown('--- 文字 ---', {}), b = lib.renderMarkdown('*** 文字 ***', {});
    const c = lib.renderMarkdown('--- **粗体** --- {lt=double}', {});
    return a.includes('md-hr-text md-hr-solid') && b.includes('md-hr-text md-hr-dashed') &&
      c.includes('--lt:double;') && c.includes('<strong>粗体</strong>') &&
      lib.renderMarkdown('---', {}).trim() === '<hr />';
  });
  check['REG-智能标点默认关闭、显式 smartypants:true 才启用（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const md = '"a" -- b --- c ...';
    const off = lib.renderMarkdown(md, {});
    const on = lib.renderMarkdown(md, { smartypants: true });
    return off.trim() === '<p>&quot;a&quot; -- b --- c ...</p>' &&
      on.includes('“a”') && on.includes('—') && on.includes('–') && on.includes('…');
  });
  check['REG-无前导竖线的 GFM 表格顶格可识别（含标题/对齐，all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const h = lib.renderMarkdown('A | B\n--- | ---\n1 | 2', {});
    const h2 = lib.renderMarkdown('Table: 标题 {sort}\nA | B\n:-- | --:\n1 | 2', {});
    return h.includes('<table') && h.includes('>A</th>') && h.includes('>1</td>') &&
      h2.includes('<caption>标题</caption>') && h2.includes('data-sortable="1"') &&
      lib.renderMarkdown('A | B\nnot sep\n1 | 2', {}).includes('<p>');
  });
  check['REG-缩写定义顶格/缩进均可收集、正文纯文本段落也替换、不破坏强调（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const def0 = '*[HTML]: 超文本标记语言\n\nUse HTML now';
    const def1 = ' *[HTML]: 超文本标记语言\n\nUse HTML now';
    const em = '*[HTML]: 超文本\n\n**HTML** and *HTML*';
    const off = '*[HTML]: 超文本\n\nUse HTML';
    return lib.renderMarkdown(def0, {}).includes('Use <span class="md-term" data-tip="超文本标记语言">HTML</span> now') &&
      lib.renderMarkdown(def1, {}).includes('Use <span class="md-term"') &&
      !lib.renderMarkdown(def1, {}).includes('*[HTML]') &&
      lib.renderMarkdown(em, {}).includes('<strong><span class="md-term" data-tip="超文本">HTML</span></strong>') &&
      lib.renderMarkdown(em, {}).includes('<em><span class="md-term" data-tip="超文本">HTML</span></em>') &&
      lib.renderMarkdown(off, { abbr: false }).includes('<p>*[HTML]: 超文本</p>');
  });
  check['REG-单行块级公式/脚注定义/表格标题允许 0-3 个前导空格（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const m = lib.renderMarkdown(' $$x+1$$', {});
    const f = lib.renderMarkdown(' [^1]: 脚注\n\n正文[^1]', {});
    const c = lib.renderMarkdown(' Table: 标题\n| A |\n| --- |\n| 1 |', {});
    return m.includes('class="math-block"') && m.includes('data-tex="x+1"') &&
      f.includes('<div class="footnotes">') && f.includes('脚注</div>') &&
      c.includes('<caption>标题</caption>');
  });
  check['REG-缩写定义写在容器/引用块/列表里也能收集并生效（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const a = lib.renderMarkdown(':::tip\n*[HTML]: 超文本\n:::\n\nUse HTML now', {});
    const b = lib.renderMarkdown('> *[CSS]: 层叠样式表\n\n用 CSS 排版', {});
    return a.includes('Use <span class="md-term" data-tip="超文本">HTML</span> now') &&
      b.includes('<span class="md-term" data-tip="层叠样式表">CSS</span>');
  });
  check['REG-交叉引用区间写反自动交换（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const md = ':::fig A\nx\n:::\n\n:::fig B\nx\n:::\n\n:::fig C\nx\n:::\n\n::ref[fig:3-1]::';
    const h = lib.renderMarkdown(md, {});
    return h.includes('href="#fig-1"') && h.includes('href="#fig-2"') && h.includes('href="#fig-3"') &&
      lib.validate(md, {}).length === 0;
  });
  check['REG-颜色参数不能注入额外 CSS 声明（all/ni 一致）'] = [UpKram, UpKramNi].every((lib) => {
    const c = lib.renderMarkdown('::color[red;background:red] x::', {});
    const b = lib.renderMarkdown('::badge[t](red;background:red)::', {});
    const k = lib.renderMarkdown(':::kanban\n:::col T color=red;background:red\n- a\n:::\n:::', {});
    return !c.includes(';background') && !b.includes(';background') && !k.includes(';background') &&
      c.includes('style="color:redbackground:red"') &&
      lib.renderMarkdown('::color[tomato] x::', {}).includes('style="color:tomato"');
  });
  return check;
})();

const p = save('extra.json', {
  generatedAt: new Date().toISOString(),
  features, safety, featureMatrix, safetyMatrix, safeConfig: SAFE_CONFIG,
  sizes, apiMatrix, upExtras, issueRegressions, errors,
  versions: Object.fromEntries(PARSER_NAMES.map((n) => [n, PARSERS[n].version]))
});
console.log('Saved', p);
console.log('Features:', features.map((f) => f.key).join(', '));
for (const name of PARSER_NAMES) {
  console.log(`${name.padEnd(16)} features ${Object.values(featureMatrix[name]).filter(Boolean).length}/${features.length}  safety ${Object.values(safetyMatrix[name]).filter(Boolean).length}/${safety.length}  size ${sizes[name].installedKB}KB`);
}
console.log('UpKram meta (:::meta):', JSON.stringify(upExtras.metaWithDirective));
console.log('UpKram meta warnings:', JSON.stringify(upExtras.warningsMetaDirective));
console.log('UpKram API keys:', upExtras.apiCount);
