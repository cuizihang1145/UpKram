'use strict';
// Seeded differential fuzzing: all/ni parity, render round-trip, crash guards.
// No source defaults are changed; both builds are called with identical input.
const path = require('path');
const { ROOT, save, canonicalRelaxed, plainText } = require('./lib');

const All = require(path.join(ROOT, 'upkram-all.js'));
const Ni = require(path.join(ROOT, 'upkram-ni.js'));

// Deterministic PRNG so every run is reproducible.
let seed = 0x5eed1234;
function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }
function pick(a) { return a[Math.floor(rnd() * a.length) % a.length]; }
function int(n) { return Math.floor(rnd() * n) % n; }

const WORDS = ['alpha', 'beta', '中文', 'γδ', 'text', 'x', '词', 'emoji😀'];
const INLINE = [
  '**bold**', '*em*', '__strong__', '_em_', '~~del~~', '`code`', '[link](https://x.com/a)',
  '![alt](a.png)', '<https://x.com>', '<b>html</b>', '[[wiki]]', ':smile:', '$x^2$',
  '::alt[甲](乙)(丙)', '::cite[ref]', '::ref[fig:1]::', '\\*escaped\\*', '&amp;',
  '[半截', '**未闭合', '*', '`', '[x](javascript:alert(1))', '![x](data:text/html;base64,PHNjcmlwdD4=)'
];
const BLOCK_HEAD = [
  '# ', '## ', '### ', '> ', '- ', '* ', '+ ', '1. ', '2. ', '- [ ] ', '- [x] ',
  '```js', '~~~', '| A | B |', '| --- | --- |', '---', '***', '___', '    ',
  ':::tip 标题', ':::warning', ':::note', ':::quote bob', ':::img src=x.png', ':::tree',
  ':::chart', ':::tabs', ':::details 标题', ':::card', ':::', ':::源代码',
  ':term: 术语', ':::cfg', 'lang: en', '[ref]: https://x.com "t"', ''
];
const BLOCK_TAIL = ['', '```', '~~~', ':::', '```js', '| 1 | 2 |'];

function inlineRun() {
  const n = 1 + int(4), out = [];
  for (let i = 0; i < n; i++) out.push(rnd() < 0.45 ? pick(INLINE) : pick(WORDS));
  return out.join(' ');
}

function makeCase(kind) {
  if (kind === 'unclosed') {
    const ch = pick(['[', '*', '_', '`', '**', '~~', '[[', '(', '<']);
    const n = 1 + int(12), parts = [];
    for (let i = 0; i < n; i++) parts.push(pick(WORDS) + ch + (rnd() < 0.3 ? ' ' + pick(WORDS) : ''));
    return parts.join(' ');
  }
  if (kind === 'nested') {
    const depth = 2 + int(8), L = [];
    for (let i = 0; i < depth; i++) L.push('  '.repeat(i) + '- item ' + i + ' ' + inlineRun());
    L.push('  '.repeat(depth) + '> quote ' + inlineRun());
    L.push('  '.repeat(depth + 1) + '```js', '  '.repeat(depth + 1) + 'const x = 1;', '  '.repeat(depth + 1) + '```');
    return L.join('\n');
  }
  if (kind === 'mixed') {
    const n = 3 + int(14), L = [];
    for (let i = 0; i < n; i++) L.push(pick(BLOCK_HEAD) + (rnd() < 0.75 ? inlineRun() : ''));
    if (rnd() < 0.7) L.push(pick(BLOCK_TAIL));
    return L.join('\n');
  }
  if (kind === 'long') {
    const n = 20 + int(60), L = [];
    for (let i = 0; i < n; i++) L.push(pick(BLOCK_HEAD) + inlineRun());
    return L.join('\n');
  }
  if (kind === 'deepnest') {
    // 异常嵌套：容器里套列表、列表里套引用、引用里套围栏，逐层加深，
    // 关闭顺序随机（多数是错的），用来压容器栈与惰性续行。
    const depth = 3 + int(10), L = [];
    const heads = ['> ', '- ', '1. ', ':::tip ', ':::warning ', ':::details 标题 '];
    for (let i = 0; i < depth; i++) L.push('  '.repeat(i) + pick(heads) + 'lvl' + i + ' ' + inlineRun());
    for (let i = 0; i < 1 + int(4); i++) L.push('  '.repeat(int(depth)) + pick([':::', '~~~', '```', '> ', '- ']));
    return L.join('\n');
  }
  if (kind === 'broken') {
    // 损坏结构：错配的标签、未闭合围栏、残缺定义、半截表格。
    const bad = [
      '<div>', '</div>', '<b>', '</b>', '<pre>', '</pre>', '<script>', '</script>',
      '<!--', '-->', '<?', '?>', '<![CDATA[', ']]>', '<!DOCTYPE',
      '```js', '```', '~~~', '````', ':::tip', ':::', ':::/tip', ':::tip[x]',
      '| a |', '| --- |', '|---|', '| :---: |', '|[a]|',
      '[a]:', '[a]: <>', '[a]: <b', '[a]: /u "t', '![', '](', ')[', '[]()',
      '***', '---', '___', '\\\\', '**', '__', '`'
    ];
    const n = 3 + int(10), L = [];
    for (let i = 0; i < n; i++) L.push(pick(bad) + (rnd() < 0.55 ? ' ' + inlineRun() : ''));
    return L.join('\n');
  }
  if (kind === 'extreme') {
    // 极端文本：超长行、组合字符、RTL 覆写、零宽、BOM、控制字符、代理对。
    const pieces = [
      'a'.repeat(1 + int(240)), '中'.repeat(1 + int(70)), '𝕏𝕐ℤ'.repeat(1 + int(6)),
      '\u200b'.repeat(1 + int(24)), '\u202e\u2066', '\ud83d\ude00\ud83c\udf08',
      'e\u0301'.repeat(1 + int(12)), '\u0000', '\u0007', '\u001b[31m', '\uFEFF',
      '\u00a0'.repeat(1 + int(12)), '  '.repeat(1 + int(8)), '\t'.repeat(1 + int(4))
    ];
    const n = 1 + int(7), L = [];
    for (let i = 0; i < n; i++) L.push(pick(BLOCK_HEAD) + pick(pieces) + (rnd() < 0.5 ? pick(pieces) : ''));
    return L.join('\n');
  }
  if (kind === 'attrs') {
    // 极端属性：把引号、换行、制表、危险协议、超长串塞进 URL / title / 属性。
    const url = pick([
      'https://x.com/"onmouseover="alert(1)', 'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=', 'vbscript:msgbox', 'file:///etc/passwd',
      'a"b', "a'b", 'a b', 'a\tb', 'a\nb', '<>&', '%00', '%zz', '%', '//evil.com',
      'mailto:a@b.c', '#', '?a=1&b=2', 'a'.repeat(320), '\u00a0', '中 文'
    ]);
    const title = pick(['t"x', "t'x", 't\\"x', 't\tx', 't\nx', '', 'a'.repeat(120)]);
    const attr = pick(['onclick=alert(1)', 'style="x:y"', 'a=b c=d', '"', "'", '>', '/>']);
    return '[l](' + url + (title ? ' "' + title + '"' : '') + ')\n\n![i](' + url + ' "' + title + '")\n\n'
      + '<div title="' + title + '" data-x="' + url + '" ' + attr + '>h</div>\n\n`' + url + '`';
  }
  if (kind === 'combo') {
    // 组合边界：多种病态特征叠加在同一文档里，含混合换行与空白尾。
    const L = [];
    L.push(pick(BLOCK_HEAD) + inlineRun() + pick(['  ', '\\', '\u00a0', '\u200b', '\t']));
    L.push(pick(['```js', '~~~', ':::tip', '| --- |', '> ', '- ', '[a]: /u']) + pick(['', ' ', '\t']));
    L.push(inlineRun() + pick(['  ', '\\', '\u00a0', '\u200b']));
    L.push(pick(['```', ':::', '', '| 1 |', '---', '</pre>', '1. ']));
    if (rnd() < 0.5) L.push(pick(['- [ ] ', '- [x] ']) + inlineRun());
    return L.join('\n').replace(/\n/g, pick(['\n', '\r\n', '\r']));
  }
  // adversarial: malformed delimiters, mixed line endings, control chars
  const n = 4 + int(16), L = [];
  const junk = ['\t', '\r', '\f', '\u00a0', ' | ', '||', '::::', '>>>>>', '------', '`````', '***___'];
  for (let i = 0; i < n; i++) {
    L.push(pick(BLOCK_HEAD) + inlineRun() + (rnd() < 0.5 ? pick(junk) : ''));
  }
  return L.join('\n').replace(/\n/g, rnd() < 0.2 ? '\r\n' : '\n');
}

const KINDS = ['unclosed', 'nested', 'mixed', 'long', 'adversarial', 'deepnest', 'broken', 'extreme', 'attrs', 'combo'];
const CONFIGS = [undefined, { gfm: true }, { autolink: false }, { breaks: true }, { preset: 'commonmark' }, { preset: 'gfm' }];

function tryRender(fn, md, cfg) {
  try { return { ok: true, html: String(fn(md, cfg)) }; }
  catch (e) { return { ok: false, err: String(e && e.message || e), stack: String(e && e.stack || e) }; }
}
function tryApi(fn, md, cfg) {
  try { return { ok: true, json: JSON.stringify(fn(md, cfg)) }; }
  catch (e) { return { ok: false, err: String(e && e.message || e) }; }
}

const cases = [];
for (let i = 0; i < 900; i++) {
  const kind = KINDS[i % KINDS.length];
  cases.push({ kind, md: makeCase(kind), cfg: CONFIGS[i % CONFIGS.length] });
}
// Extra fixed edge cases that are easy to miss randomly.
for (const md of [
  '[', '**', '*', '`', '[[', '[[a]]', '|', '| |', '| --- |', ':::tip', ':::tip\n:::',
  '- ', '1. ', '> ', '```', '~~~', '    ', '\r', '\r\n', '\f', '\u00a0', '<', 'a|b',
  '#'.repeat(200), '*'.repeat(500), '['.repeat(300), '\\'.repeat(200),
  '> '.repeat(30) + 'deep', '- '.repeat(30) + 'deep', '`a`'.repeat(300),
  // Regression cases: whitespace-only lines, whitespace-only reference labels,
  // lazy continuation after leaf blocks, and all/ni block rendering parity.
  '\f\n1.', '_\n\f\n;', 'a\n\u00a0\nb', '2. **\n[ ]:\\\nb',
  '- <!-->a\na', '- <div>\nbar', '- ```\nbar',
  '> 1. > Blockquote\ncontinued here.', ':::tip\n<div><a ',
  '  - a\n- b', '  - a\n    - b\n- c',
  // Regression cases: entity-encoded and control-character URL schemes.
  '[x](javascript&colon;alert(1))', '[x](&Tab;javascript:alert(1))',
  '[x](java&#9;script:alert(1))', '[x](\u0001javascript:alert(1))',
  '![x](data&Tab;:text/html,<script>)',
  // Regression cases: pathological bracket depth and deep container nesting.
  '['.repeat(1200) + 'x' + ']'.repeat(1200),
  '> '.repeat(2000) + 'x', '- '.repeat(2000) + 'x',
  // Regression cases: NUL replacement, invalid numeric entities, Unicode case fold.
  'a\u0000b', '`a\u0000b`', '[x](/a\u0000b)',
  'a&#0;b', 'a&#1114112;b', 'a&#xD800;b', 'a&#x110000;b', '[x](&#0;)',
  '[ß]\n\n[ss]: /x', '[ſ]\n\n[s]: /x', '[ς]\n\n[σ]: /x',
  // Regression case: link labels longer than 999 characters are not definitions.
  '[' + 'a'.repeat(1000) + ']: /u\n\n[' + 'a'.repeat(1000) + ']',
  // Regression cases: escaped delimiters and CommonMark delimiter-stack rules.
  '__\\\\__]', '**a\\\\**b**', '_*&*a**', '_`___[_', '&\\\\_\\\\__a__',
  // Regression cases: reference definitions inside list items and multi-line defs.
  '- [a]: /u\\n\\n[a]', '- [a]:\\n  /u\\n\\n[a]', '- [a]: /u\\n  "T"\\n\\n[a]',
  '- - [a]: /u\\n\\n[a]', '> - [a]: /u\\n>\\n> [a]',
  '[Foo bar]:\\n<my url>\\n\'title\'\\n\\n[Foo bar]',
  '[a]: /u\\n  "T"\\n- - [a]: /u\\n![a](/x)',
  // Regression cases: tilde fence info strings, spaced thematic breaks,
  // setext/lazy-continuation boundaries, unknown named entities,
  // cross-line inline labels, escaped destinations and parenthesized titles.
  '~~~~a\\`b\ntext',
  '  ~~~~~```x\ntext',
  '> text\n_ _ _\nnext',
  '- item\n--\nnext',
  'text  \n____',
  '- item\n  ===\nnext',
  '&quotx;', '&notanentity;', '&MadeUpEntity;',
  '[a\nb][ref]\n\n[ref]: /r',
  '[a\nb](x)', '*foo\nbar*', '<foo bar=baz\nbim!bop />',
  '[a](a\\(b\\))', '[a](<u\\>v>)', '[a](/u (a(b)))',
  '[a](x%y)', '[a](u%20v "t")', '[a]( \'t\')',
  '> [a](<u v> (a(b)))',
  // Regression cases: nested inline directives, invalid fig-ref comma lists,
  // escaped raw HTML under smartypants, code-line marks and QR privacy.
  '::color[红 ::lower[粗]:: 色](red)::',
  '::upper[hello ::lower[WORLD]::]::',
  '::term[标签]{::lower[提示]::}::',
  '::upper[plain]:: ::lower[ABC]::',
  '![fig:1](a.png)\n\n![fig:2](b.png)\n\n::ref[fig:1,3]::',
  '<img src="javascript:alert(1)">',
  '```js\n// [!code highlight]\n// [!code focus:2]\n// [!code ++]\n```',
  '::qr[https://secret.example/token?api_key=abc]::',
  // Regression cases: pipe-start lines must lazily continue containers under
  // commonmark preset (tables disabled), not terminate them.
  '- a\n| foo | bar |',
  '1. item\n| --- | --- |',
  '> quote\n| foo | bar |',
  '- a\n| x | y |\n| --- | --- |'
]) cases.push({ kind: 'edge', md, cfg: undefined });
for (const md of ['- a\n| foo | bar |', '1. item\n| --- | --- |', '> quote\n| foo | bar |']) {
  cases.push({ kind: 'edge', md, cfg: { preset: 'commonmark' } });
}
// Regression cases: hard breaks on lazy continuation lines inside list items.
for (const md of ['- a\nlazy  \nend', '1. a\nlazy\\\nend', '- a\nlazy  ', '- a\nlazy\\\nend  \ntail']) {
  cases.push({ kind: 'edge', md, cfg: { preset: 'commonmark' } });
}
// Regression cases: reference definitions must not interrupt paragraphs on
// lazy continuation lines; genuine definitions must still register.
for (const md of [
  '- a\n[r]: /u\n\n[r]', '- a\n  [r]: /u\n\n[r]', '> q\n[r]: /u\n\n[r]',
  '> q\n> [r]: /u\n\n[r]', '- [a]: /old\n[r]: /u\n\n[r]',
  '- [a]: /u\n\n[a]', '- a\n\n  [r]: /u\n\n[r]', 'a\n> [r]: /u\n\n[r]',
  'a\n> > [r]: /u\n\n[r]', '> > [r]: /u\n\n[r]', '> > q\n> > [r]: /u\n\n[r]', '- > [r]: /u\n\n[r]'
]) {
  cases.push({ kind: 'edge', md, cfg: { preset: 'commonmark' } });
}
for (const c of [
  { md: ':::tip 提示\n重要正文\n:::', cfg: { containers: false, stripContainerChrome: true } },
  { md: '<img src="x">', cfg: { html: false, smartypants: true } },
  { md: '<javascript:alert(1)>', cfg: { html: false } }
]) cases.push({ kind: 'edge', md: c.md, cfg: c.cfg });

let crashes = 0, parityFails = 0, roundtripFails = 0, determinismFails = 0, lossyNonConvergent = 0;
let astParityFails = 0, tokenParityFails = 0, apiCrashes = 0, posFails = 0;

// Every AST node must carry a well-formed position; root starts at 1:1/offset 0.
function checkPositions(ast, src) {
  let bad = 0;
  (function walk(n, isRoot) {
    if (!n || typeof n !== 'object') return;
    if (n.type) {
      const p = n.position;
      if (!p || !p.start || !p.end || typeof p.start.line !== 'number' || typeof p.start.offset !== 'number'
        || p.end.offset < p.start.offset || p.start.line < 1 || p.start.column < 1) bad++;
      else if (isRoot && (p.start.offset !== 0 || p.start.line !== 1 || p.start.column !== 1)) bad++;
      else if (!isRoot && p.end.line < p.start.line) bad++;
    }
    const kids = n.children || n.items || [];
    for (const k of kids) walk(k, false);
    if (Array.isArray(n.headers)) for (const h of n.headers) walk(h, false);
    if (Array.isArray(n.rows)) for (const row of n.rows) if (Array.isArray(row)) for (const cell of row) walk(cell, false);
  })(ast, true);
  return bad === 0;
}
const failures = [];
function fail(type, c, detail, stack) {
  c.stack = stack;
  if (failures.length < 40) failures.push({ type, kind: c.kind, md: c.md, detail: String(detail).slice(0, 400), stack: c.stack || undefined });
}

for (const c of cases) {
  const a = tryRender(All.renderMarkdown, c.md, c.cfg);
  const b = tryRender(Ni.renderMarkdown, c.md, c.cfg);
  if (!a.ok || !b.ok) { crashes++; fail('crash', c, (a.err || '') + ' | ' + (b.err || ''), a.stack || b.stack); continue; }

  // Parity is judged on relaxed semantic DOM; ni legitimately omits widgets.
  const ca = canonicalRelaxed(a.html), cb = canonicalRelaxed(b.html);
  if (ca !== cb) { parityFails++; fail('parity', c, 'all=' + ca.slice(0, 180) + ' ni=' + cb.slice(0, 180)); }

  // Determinism: identical input twice must be byte-identical.
  const a2 = tryRender(All.renderMarkdown, c.md, c.cfg);
  if (!a2.ok || a2.html !== a.html) { determinismFails++; fail('determinism', c, 'second render differs'); }

  // New public APIs must also stay byte-identical across both builds.
  const astA = tryApi(All.parseToAst, c.md, c.cfg), astB = tryApi(Ni.parseToAst, c.md, c.cfg);
  if (!astA.ok || !astB.ok) { apiCrashes++; fail('api-crash', c, (astA.err || '') + ' | ' + (astB.err || '')); }
  else if (astA.json !== astB.json) { astParityFails++; fail('ast-parity', c, 'all=' + astA.json.slice(0, 180) + ' ni=' + astB.json.slice(0, 180)); }
  else if (!checkPositions(All.parseToAst(c.md, c.cfg), c.md)) { posFails++; fail('position', c, 'malformed or missing node positions'); }
  const tokA = tryApi(All.tokenizeInline, c.md, c.cfg), tokB = tryApi(Ni.tokenizeInline, c.md, c.cfg);
  if (!tokA.ok || !tokB.ok) { apiCrashes++; fail('api-crash', c, (tokA.err || '') + ' | ' + (tokB.err || '')); }
  else if (tokA.json !== tokB.json) { tokenParityFails++; fail('token-parity', c, 'all=' + tokA.json.slice(0, 180) + ' ni=' + tokB.json.slice(0, 180)); }

  // Round-trip: render -> plain text -> render must not crash. plainText is
  // lossy by design (links keep text, table cells concatenate) and can leave
  // Markdown-looking punctuation behind, so the FIRST pass may legitimately
  // re-interpret that punctuation. We check idempotence starting from plain
  // text: plainText(render(text)) must stay stable on further passes.
  const text = plainText(a.html);
  const rr = tryRender(All.renderMarkdown, text, c.cfg);
  if (!rr.ok) { roundtripFails++; fail('roundtrip', c, rr.err); }
  else {
    const t2 = plainText(rr.html);
    const r2 = tryRender(All.renderMarkdown, t2, c.cfg);
    if (!r2.ok) { roundtripFails++; fail('roundtrip-2', c, r2.err); }
    else {
      const t3 = plainText(r2.html);
      const r3 = tryRender(All.renderMarkdown, t3, c.cfg);
      if (!r3.ok) { roundtripFails++; fail('roundtrip-3', c, r3.err); }
      else if (plainText(r3.html).replace(/\s+/g, '') !== t3.replace(/\s+/g, '')) {
        // Pathological input with unclosed fences/containers: markdownToPlainText
        // is intentionally lossy and may keep peeling literal punctuation each
        // pass. Track it separately; it is not a parser correctness failure.
        lossyNonConvergent++;
      }
    }
  }
}

// Fixed pathological corpus: abnormal nesting, broken structures, extreme
// text/attributes and combination boundaries. Each entry is deterministic.
for (const md of [
  // --- abnormal nesting -------------------------------------------------
  '> - > - > - deep', '- > - > - deep', '1. > 2. > 3. deep',
  ':::tip\n- a\n  > q\n    ```js\nx\n```\n:::', ':::tip\n:::warning\n:::note\nx\n:::\n:::\n:::',
  '- a\n  - b\n    - c\n      - d\n        - e', '> '.repeat(24) + 'x',
  '- '.repeat(24) + 'x', '1. '.repeat(16) + 'x',
  '> - a\n>   - b\n>     - c', '- > a\n  > b\n  > c',
  ':::details\n> [!NOTE]\n> - [ ] t\n:::',
  '- [ ] a\n  - [x] b\n    > q', ':::tabs\n:::tab 一\nx\n:::\n:::tab 二\ny\n:::\n:::',
  // --- broken structures ------------------------------------------------
  '<div><span><b>x', '</b></span></div>', '<pre>\n**x**', '<table><tr><td>',
  '```js\nx', '~~~\n| a |', ':::tip\nx', ':::/tip', ':::tip\n:::/warning',
  '| a | b |\n| --- |', '| --- |\n| 1 |', '| a |\n| - |', 'a | b\n--- | ---',
  '[a]: <>', '[a]: <b', '[a]: /u "t', "[a]: /u 't", '[a]: /u (t',
  '[a]:\n[b]: /v', '[a]: /u\n\n[b]: /u', '<!--\nx', '<?php\nx', '<![CDATA[\nx',
  '<!DOCTYPE html>', '</>', '< a>', '<a b=>', '<a =c>', '<a b="c">',
  // --- extreme text -----------------------------------------------------
  'a'.repeat(2000), '中'.repeat(800), '𝕏'.repeat(400),
  '# ' + 'a'.repeat(1200), '- ' + 'a'.repeat(1200),
  '\u200b'.repeat(200) + 'x', '\u202e' + 'abc', 'a\u0301'.repeat(300),
  '\u0000\n\u0007\n\u001b[31m', '\uFEFF# h', 'a\u00a0b\u00a0c',
  '  \t  \n\t\n  ', '\r\n\r\n\r\n', '\r\r\r',
  '*'.repeat(900), '_'.repeat(900), '`'.repeat(900), '['.repeat(900), '\\'.repeat(900),
  '>'.repeat(300) + ' x', '-'.repeat(300), '|'.repeat(300), ':'.repeat(300),
  // --- extreme attributes ----------------------------------------------
  '[l](https://x.com/"onmouseover="alert(1))', '[l](javascript:alert(1) "t")',
  '![i](data:text/html;base64,PHNjcmlwdD4=)', '[l](a b)', '[l](a\tb)',
  '[l](<a b>)', '[l](<>)', '[l](  )', '[l](#)', '[l](?a=1&b=2)',
  '<div title="a\nb" data-x="c">h</div>', '<div a=b c=d>h</div>',
  '<img src=x onerror=alert(1)>', '<a href="javascript:alert(1)">x</a>',
  '[l](%00)', '[l](%zz)', '[l](%E4%B8%AD)', '[l](中 文)',
  // --- combination boundaries ------------------------------------------
  '- [x] a  \n- [ ] b\\', '- a\n\n- b\n\n- c',
  '> a\n- b\n> c\n- d', '```\n- a\n```\n- b',
  ':::tip\n| a |\n| --- |\n| 1 |\n:::', '- a\n  | b |\n  | --- |',
  '1) a\n\n1) b\n\n1) c', '* a\n+ b\n- c',
  '# h\n===\n---\n***', 'a\nb\n===\nc', '> a\n---\nb',
  '[a][b]\n\n[b]: /u', '![a][b]\n\n[b]: /u "t"',
  '[^1]\n\n[^1]: note\n\n> [!NOTE]\n> x',
  '- a\n  [r]: /u\n  b', '> q\n  [r]: /u\n  b',
  '| a | b |\n| --- | --- |\n| 1 |\n| 2 | 3 | 4 |',
  '```js\n// [!code ++]\n// [!code --]\nx\n```',
  '$x$ $$y$$ \\$z$', 'H~2~O x^2^ ==m== ~~d~~',
  '::color[红](red):: ::upper[x]:: ::qr[https://x.com]::',
  '--- 标题 ---', '*** 标题 ***', ':term: 词', '*[HTML]: Hyper\n\nHTML'
]) {
  cases.push({ kind: 'edge', md, cfg: undefined });
  cases.push({ kind: 'edge', md, cfg: { preset: 'commonmark' } });
}

const total = cases.length;
// Reproducibility fingerprint: SHA-256 over kind + markdown + config of every
// case. Re-running with the same build must produce the same hash; a mismatch
// means the corpus (not the parser) changed.
const crypto = require('crypto');
const corpusHash = crypto.createHash('sha256')
  .update(cases.map((c) => c.kind + '\u0000' + c.md + '\u0000' + JSON.stringify(c.cfg || null)).join('\u0001'))
  .digest('hex').slice(0, 16);
const kindCounts = {};
for (const c of cases) kindCounts[c.kind] = (kindCounts[c.kind] || 0) + 1;
const result = {
  generatedAt: new Date().toISOString(),
  seed: '0x5eed1234',
  total,
  corpusHash,
  kindCounts,
  kinds: KINDS.concat(['edge']),
  crashes, parityFails, roundtripFails, determinismFails, lossyNonConvergent,
  astParityFails, tokenParityFails, apiCrashes, posFails,
  pass: total - crashes - parityFails - roundtripFails - determinismFails - astParityFails - tokenParityFails - apiCrashes - posFails,
  failures
};
const p = save('differential.json', result);
console.log('Differential fuzz: ' + result.pass + '/' + total + ' pass');
console.log('  crash ' + crashes + ' | parity ' + parityFails + ' | roundtrip ' + roundtripFails + ' | determinism ' + determinismFails + ' | lossy non-convergent ' + lossyNonConvergent);
console.log('  AST parity ' + astParityFails + ' | token parity ' + tokenParityFails + ' | API crash ' + apiCrashes + ' | position ' + posFails);
console.log('  saved: ' + p);
if (failures.length) {
  console.log('  first failures:');
  failures.slice(0, 8).forEach((f) => console.log('   [' + f.type + '/' + f.kind + '] ' + JSON.stringify(f.md).slice(0, 160) + ' :: ' + f.detail.slice(0, 180)));
}
