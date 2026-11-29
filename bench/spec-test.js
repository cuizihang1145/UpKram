'use strict';
// Official CommonMark 0.30 conformance suite (652 examples).
const { PARSERS, PARSER_NAMES, evaluate, evaluateRelaxed, loadSpec, save, setUpKramSpecConfig } = require('./lib');
// Test-adapter-only standard semantics (source defaults untouched).
setUpKramSpecConfig({ lazycontinuation: true, autolink: false, wikilink: false });

const examples = loadSpec('commonmark-spec.txt');
console.log(`Loaded ${examples.length} official CommonMark examples`);

const results = {};
for (const name of PARSER_NAMES) results[name] = { rows: [], crashes: 0 };

for (let i = 0; i < examples.length; i++) {
  const ex = examples[i];
  for (const name of PARSER_NAMES) {
    let actual, err = null;
    const t0 = process.hrtime.bigint();
    try { actual = PARSERS[name].render(ex.md); }
    catch (e) { err = e && e.message ? e.message : String(e); actual = ''; }
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const m = err
      ? { exact: false, dom: false, text: false, sim: 0, relaxedDom: false }
      : { ...evaluate(ex.md, ex.html, actual), ...evaluateRelaxed(ex.html, actual) };
    results[name].rows.push({
      n: ex.n, section: ex.section,
      exact: m.exact, dom: m.dom, text: m.text, sim: m.sim, relaxed: m.relaxedDom,
      ms, error: err, actual: m.dom ? undefined : String(actual).slice(0, 600)
    });
    if (err) results[name].crashes++;
  }
  if ((i + 1) % 150 === 0) console.log(`  ${i + 1}/${examples.length} done`);
}

const summary = {};
for (const name of PARSER_NAMES) {
  const r = results[name], rows = r.rows, total = rows.length;
  const cnt = (k) => rows.filter((x) => x[k]).length;
  const sections = {};
  for (const row of rows) {
    const s = sections[row.section] || (sections[row.section] = { total: 0, dom: 0, exact: 0, text: 0, relaxed: 0, sim: 0 });
    s.total++; s.dom += row.dom ? 1 : 0; s.exact += row.exact ? 1 : 0;
    s.text += row.text ? 1 : 0; s.relaxed += row.relaxed ? 1 : 0; s.sim += row.sim;
  }
  for (const s of Object.values(sections)) {
    s.rate = s.dom / s.total; s.relaxedRate = s.relaxed / s.total;
    s.avgSim = s.sim / s.total; delete s.sim;
  }
  summary[name] = {
    label: PARSERS[name].label, version: PARSERS[name].version,
    total,
    exact: cnt('exact'), dom: cnt('dom'), text: cnt('text'), relaxed: cnt('relaxed'),
    crashes: r.crashes,
    exactRate: cnt('exact') / total,
    domRate: cnt('dom') / total,
    relaxedRate: cnt('relaxed') / total,
    textRate: cnt('text') / total,
    avgSim: rows.reduce((a, x) => a + x.sim, 0) / total,
    totalMs: rows.reduce((a, x) => a + x.ms, 0),
    sections,
    failures: rows.filter((x) => !x.relaxed).slice(0, 60).map((x) => ({
      n: x.n, section: x.section, error: x.error, actual: x.actual,
      md: examples[x.n - 1].md.slice(0, 300), expected: examples[x.n - 1].html.slice(0, 300)
    }))
  };
}

const out = {
  spec: 'CommonMark 0.30', exampleCount: examples.length,
  generatedAt: new Date().toISOString(), summary,
  passMatrix: examples.map((ex, i) => ({
    n: ex.n, section: ex.section,
    pass: Object.fromEntries(PARSER_NAMES.map((p) => [p, results[p].rows[i].dom]))
  }))
};
const p = save('spec.json', out);
console.log('Saved', p);
for (const name of PARSER_NAMES) {
  const s = summary[name];
  console.log(`${name.padEnd(16)} DOM ${(s.domRate * 100).toFixed(1)}%  增强感知 ${(s.relaxedRate * 100).toFixed(1)}%  exact ${(s.exactRate * 100).toFixed(1)}%  text ${(s.textRate * 100).toFixed(1)}%  crashes ${s.crashes}`);
}
