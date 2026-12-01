'use strict';
// Official GFM spec (github.github.com/gfm) conformance suite, extracted from
// the published HTML. 677 examples: CommonMark core + GFM extensions.
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');
const { ROOT, PARSERS, PARSER_NAMES, evaluate, evaluateRelaxed, save, setUpKramSpecConfig } = require('./lib');
// The published GFM spec merges two test contexts into one document:
// base chapter examples are written with extensions off (cmark-gfm runs
// test/spec.txt with no extensions), while examples from section 6.9 on
// are written with GitHub's extensions on (cmark-gfm runs test/extensions.txt
// with table/strikethrough/autolink/tagfilter/footnotes/tasklist enabled).
// Mirror that split by preset: <622 -> gfm-core, >=622 -> gfm. Presets carry
// the complete standard config (including lazy continuation), so no extra
// adapter options are needed.

const doc = parse5.parse(fs.readFileSync(path.join(ROOT, 'gfm-spec.html'), 'utf8'));
function walk(n, fn) {
  if (!n) return;
  fn(n);
  (n.childNodes || []).forEach((c) => walk(c, fn));
}
function textOf(n) {
  if (n.nodeName === '#text') return String(n.value || '');
  if (n.nodeName === '#comment') return '';
  if (n.tagName === 'br') return '\n';
  return (n.childNodes || []).map(textOf).join('');
}
function hasClass(n, cls) {
  return (n.attrs || []).some((a) => a.name === 'class' && a.value.split(/\s+/).includes(cls));
}
function findCode(n, lang, out) {
  walk(n, (x) => { if (x.tagName === 'code' && hasClass(x, 'language-' + lang)) out.push(x); });
}

const examples = [];
walk(doc, (n) => {
  const id = (n.attrs || []).find((a) => a.name === 'id');
  if (!id || !/^example-\d+$/.test(id.value) || !hasClass(n, 'example')) return;
  const mdNodes = [], htmlNodes = [];
  findCode(n, 'markdown', mdNodes);
  findCode(n, 'html', htmlNodes);
  if (!mdNodes.length || !htmlNodes.length) return;
  const md = textOf(mdNodes[0]).replace(/→/g, '\t').replace(/^\n|\n$/g, '');
  const html = textOf(htmlNodes[0]).replace(/→/g, '\t').replace(/^\n|\n$/g, '');
  examples.push({ n: examples.length + 1, gfmId: Number(id.value.slice(8)), md, html });
});
console.log(`Loaded ${examples.length} official GFM examples`);
const extendedAutolinkMd = new Set(examples.filter((x) => x.gfmId >= 622).map((x) => x.md));
setUpKramSpecConfig((s) => ({ preset: extendedAutolinkMd.has(s) ? 'gfm' : 'gfm-core' }));

const results = {};
for (const name of PARSER_NAMES) results[name] = { rows: [], crashes: 0 };
for (let i = 0; i < examples.length; i++) {
  const ex = examples[i];
  for (const name of PARSER_NAMES) {
    let actual, err = null;
    try { actual = PARSERS[name].render(ex.md); }
    catch (e) { err = e && e.message ? e.message : String(e); actual = ''; }
    const m = err
      ? { exact: false, dom: false, text: false, sim: 0, relaxedDom: false }
      : { ...evaluate(ex.md, ex.html, actual), ...evaluateRelaxed(ex.html, actual) };
    results[name].rows.push({ n: ex.n, gfmId: ex.gfmId, exact: m.exact, dom: m.dom, text: m.text, sim: m.sim, relaxed: m.relaxedDom, error: err });
    if (err) results[name].crashes++;
  }
}

const summary = {};
for (const name of PARSER_NAMES) {
  const rows = results[name].rows, total = rows.length;
  const cnt = (k) => rows.filter((x) => x[k]).length;
  summary[name] = {
    label: PARSERS[name].label, total,
    exact: cnt('exact'), dom: cnt('dom'), text: cnt('text'), relaxed: cnt('relaxed'),
    crashes: results[name].crashes,
    exactRate: cnt('exact') / total, domRate: cnt('dom') / total,
    relaxedRate: cnt('relaxed') / total,
    textRate: cnt('text') / total,
    avgSim: rows.reduce((a, x) => a + x.sim, 0) / total,
    failures: rows.filter((x) => !x.relaxed).slice(0, 50).map((x) => ({
      gfmId: x.gfmId, md: examples[x.n - 1].md.slice(0, 300),
      expected: examples[x.n - 1].html.slice(0, 300),
      actual: PARSERS[name].render(examples[x.n - 1].md).slice(0, 400)
    }))
  };
}
const p = save('gfm.json', { spec: 'GFM (github.github.com/gfm)', exampleCount: examples.length, generatedAt: new Date().toISOString(), summary });
console.log('Saved', p);
for (const name of PARSER_NAMES) {
  const s = summary[name];
  console.log(`${name.padEnd(16)} DOM ${(s.domRate * 100).toFixed(1)}%  增强感知 ${(s.relaxedRate * 100).toFixed(1)}%  exact ${(s.exactRate * 100).toFixed(1)}%  text ${(s.textRate * 100).toFixed(1)}%`);
}
