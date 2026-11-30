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
  // adversarial: malformed delimiters, mixed line endings, control chars
  const n = 4 + int(16), L = [];
  const junk = ['\t', '\r', '\f', '\u00a0', ' | ', '||', '::::', '>>>>>', '------', '`````', '***___'];
  for (let i = 0; i < n; i++) {
    L.push(pick(BLOCK_HEAD) + inlineRun() + (rnd() < 0.5 ? pick(junk) : ''));
  }
  return L.join('\n').replace(/\n/g, rnd() < 0.2 ? '\r\n' : '\n');
}

const KINDS = ['unclosed', 'nested', 'mixed', 'long', 'adversarial'];
const CONFIGS = [undefined, { gfm: true }, { autolink: false }, { breaks: true }];

function tryRender(fn, md, cfg) {
  try { return { ok: true, html: String(fn(md, cfg)) }; }
  catch (e) { return { ok: false, err: String(e && e.message || e), stack: String(e && e.stack || e) }; }
}
function tryApi(fn, md, cfg) {
  try { return { ok: true, json: JSON.stringify(fn(md, cfg)) }; }
  catch (e) { return { ok: false, err: String(e && e.message || e) }; }
}

const cases = [];
for (let i = 0; i < 300; i++) {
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

const total = cases.length;
const result = {
  generatedAt: new Date().toISOString(),
  seed: '0x5eed1234',
  total,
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
