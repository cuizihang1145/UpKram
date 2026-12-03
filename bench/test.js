#!/usr/bin/env node
'use strict';
/**
 * UpKram 一键测试 —— 单入口跑完全部检查，汇总成一张表，任一失败退出码非零。
 *
 *   node bench/test.js                 全量（约 18s，重跑所有套件，含速度实测）
 *   node bench/test.js --quick         快速（约 2s，只读已有结果 + 实时轻量断言）
 *   node bench/test.js --verbose       附带每个子套件的原始输出
 *   node bench/test.js --report        额外重新生成 UpKram_Benchmark_Report.html
 *   node bench/test.js --only spec     只重跑某个套件（spec/gfm/determinism/extra/differential/speed）
 *   node bench/test.js --json          以 JSON 输出汇总（供 CI / 脚本消费）
 *
 * 检查分两类：
 *   套件类   —— 需要重跑 bench/*.js，结果落盘到 bench/results/*.json
 *   实时类   —— 版本一致性、包结构、构建产物、双版 API、文档渲染与链接，
 *              每次都现场校验，不依赖缓存的 JSON
 *
 * 现有 bench/*.js 完全不改：它们大多不设置退出码，本入口通过读取结果 JSON
 * 自行断言，因此可以直接用于 CI / pre-commit 判红。
 */

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const RESULTS = path.join(__dirname, 'results');
const BLOB = 'https://github.com/cuizihang1145/UpKram/blob/main/';
const argv = process.argv.slice(2);
const QUICK = argv.includes('--quick');
const VERBOSE = argv.includes('--verbose');
const AS_JSON = argv.includes('--json');
const WITH_REPORT = argv.includes('--report');
const onlyIdx = argv.indexOf('--only');
const ONLY = onlyIdx >= 0 ? argv[onlyIdx + 1] : null;

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const t0 = Date.now();
const rows = [];

function add(name, detail, ok) {
  rows.push({ name, detail: String(detail), ok: !!ok });
}
function readJSON(name) {
  return JSON.parse(fs.readFileSync(path.join(RESULTS, name + '.json'), 'utf8'));
}
function run(script, args) {
  return cp.execFileSync(process.execPath, [path.join(__dirname, script)].concat(args || []), {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  });
}
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }
function pct(x) { return (x * 100).toFixed(1) + '%'; }
const EXPECTED_PARSERS = 6;

// ---------------------------------------------------------------- 套件类

// Speed: full matrix takes ~5 min, so the one-command runner uses --quick
// (2 sizes x 2 corpora x 3 rounds). `npm run test:speed` and `--report`
// regenerate the full 4 x 6 x 9 matrix that the benchmark report uses.
const SUITES = [
  { key: 'spec', script: 'spec-test.js', label: 'CommonMark 0.31.2', file: 'spec' },
  { key: 'gfm', script: 'gfm-test.js', label: 'GFM 0.29', file: 'gfm' },
  { key: 'determinism', script: 'determinism.js', label: '输出确定性', file: 'determinism' },
  { key: 'extra', script: 'extra.js', label: '能力/安全/回归', file: 'extra' },
  { key: 'differential', script: 'differential.js', label: '差分模糊护栏', file: 'differential' },
  { key: 'speed', script: 'speed.js', label: '速度实测', file: 'speed', args: ['--quick'] }
];

const suiteStatus = {};
if (!QUICK) {
  const list = ONLY ? SUITES.filter((s) => s.key === ONLY) : SUITES;
  if (ONLY && !list.length) {
    console.error('unknown --only value: ' + ONLY + ' (expected ' + SUITES.map((s) => s.key).join(', ') + ')');
    process.exit(2);
  }
  for (const s of list) {
    let ok = true, out = '';
    const ts = Date.now();
    // Speed is environment-dependent and slow. Default one-command runs read
    // the cached full matrix instead of overwriting it with a short sample.
    // Explicit `--only speed` runs quick; `--report` runs the full matrix.
    if (s.key === 'speed' && !ONLY && !WITH_REPORT) {
      suiteStatus[s.key] = { ok: true, ms: 0, cached: true };
      if (VERBOSE) console.log('\n[speed] using cached bench/results/speed.json (run `npm run test:speed` to refresh)\n');
      continue;
    }
    const args = s.key === 'speed' && WITH_REPORT ? [] : (s.args || []);
    try { out = run(s.script, args); }
    catch (e) {
      ok = false;
      out = [e.stdout, e.stderr, e.message].filter(Boolean).join('\n');
    }
    suiteStatus[s.key] = { ok, ms: Date.now() - ts };
    if (VERBOSE || !ok) {
      const clean = out.split('\n').filter((l) => !/^\[UpKram\]/.test(l)).join('\n').trim();
      console.log('\n--- ' + s.script + (ok ? '' : ' (FAILED)') + ' ---\n' + clean.slice(-2500) + '\n');
    }
  }
  if (WITH_REPORT) {
    try { run('report.js'); } catch (e) { add('基准报告', 'report.js 执行失败: ' + e.message, false); }
  }
}

function suiteData(name) {
  try { return readJSON(name); }
  catch (e) { add('结果文件 ' + name + '.json', '读取失败: ' + e.message, false); return null; }
}

// 1) CommonMark / GFM
for (const s of SUITES.slice(0, 2)) {
  const d = suiteData(s.file);
  if (!d) continue;
  const u = d.summary.UpKram;
  if (!u) { add(s.label, '缺少 UpKram 汇总', false); continue; }
  const ok = u.exactRate === 1 && u.domRate === 1 && u.relaxedRate === 1 && u.crashes === 0;
  add(s.label,
    u.exact + '/' + u.total + ' 字节 ' + pct(u.exactRate) +
    '  DOM ' + pct(u.domRate) + '  增强感知 ' + pct(u.relaxedRate) + '  崩溃 ' + u.crashes,
    ok);
  if (suiteStatus[s.key] && !suiteStatus[s.key].ok) add(s.label + ' 子套件', '进程异常退出', false);
}

// 2) 确定性
{
  const d = suiteData('determinism');
  if (d) {
    const vals = Object.values(d.results || {});
    const good = vals.filter((v) => v && v.deterministic === true).length;
    add('输出确定性', good + '/' + vals.length + ' 个解析器 deterministic', vals.length > 0 && good === vals.length);
  }
  if (suiteStatus.determinism && !suiteStatus.determinism.ok) add('确定性 子套件', '进程异常退出', false);
}

// 3) 差分模糊护栏
{
  const d = suiteData('differential');
  if (d) {
    const keys = ['crashes', 'parityFails', 'roundtripFails', 'determinismFails',
      'astParityFails', 'tokenParityFails', 'apiCrashes', 'posFails'];
    const bad = keys.filter((k) => (d[k] || 0) !== 0);
    add('差分模糊护栏',
      d.pass + '/' + d.total + ' 通过' + (bad.length ? '  异常项: ' + bad.join(',') : '  parity/AST/token/position 全 0'),
      d.pass === d.total && bad.length === 0);
  }
  if (suiteStatus.differential && !suiteStatus.differential.ok) add('差分 子套件', '进程异常退出', false);
}

// 3b) 速度实测：验证矩阵完整、统计字段齐全、归一化分到位，不设速度阈值
{
  const d = suiteData('speed');
  if (d) {
    const cellCount = (d.cells || []).length;
    const expected = EXPECTED_PARSERS * cellCount;
    let got = 0, bad = 0;
    for (const name of Object.keys(d.results || {})) {
      for (const v of Object.values(d.results[name] || {})) {
        got++;
        if (v.error || !Number.isFinite(v.medianMs) || !Number.isFinite(v.minMs)
          || !Number.isFinite(v.p95Ms) || !Number.isFinite(v.kbPerSec) || v.rounds < 1) bad++;
      }
    }
    const scoresOk = Object.keys(d.speedScore || {}).length === EXPECTED_PARSERS
      && Object.values(d.speedScore || {}).every((x) => Number.isFinite(x) && x >= 0 && x <= 1);
    add('速度实测', got + ' / ' + expected + ' 单元（' + (d.docs || []).length + ' 档 × ' + (d.corpora || []).length
      + ' 语料 × ' + d.rounds + ' 轮，min/中位/p95/吞吐齐全）',
      cellCount > 0 && got === expected && bad === 0);
    add('速度归一化', '6 解析器按字节加权吞吐比（最快 = 1）', scoresOk);
  }
  if (suiteStatus.speed && !suiteStatus.speed.ok) add('速度 子套件', '进程异常退出', false);
}

// 4) extra：能力、安全、issue 回归、导出 API
{
  const d = suiteData('extra');
  if (d) {
    const feats = Object.values(d.featureMatrix.UpKram || {});
    const safes = Object.values(d.safetyMatrix.UpKram || {});
    const issues = Object.values(d.issueRegressions || {});
    const errs = Object.values(d.errors || {}).filter((v) => Array.isArray(v) ? v.length : !!v).length;
    add('能力矩阵', 'UpKram ' + feats.filter(Boolean).length + '/' + feats.length, feats.length > 0 && feats.every(Boolean));
    add('安全过滤', 'UpKram ' + safes.filter(Boolean).length + '/' + safes.length, safes.length > 0 && safes.every(Boolean));
    add('Issue 回归', issues.filter(Boolean).length + '/' + issues.length, issues.length > 0 && issues.every(Boolean));
    const up = d.upExtras || {};
    add('导出 API', (up.apiCount || 0) + ' 个' + (up.exportedApi ? '（声明 ' + up.exportedApi.length + '）' : ''),
      up.apiCount > 0 && (!up.exportedApi || up.apiCount === up.exportedApi.length));
    add('套件运行时异常', errs === 0 ? '6 个解析器均无 error' : errs + ' 个解析器报 error', errs === 0);
  }
  if (suiteStatus.extra && !suiteStatus.extra.ok) add('能力/安全 子套件', '进程异常退出', false);
}

// ---------------------------------------------------------------- 实时类

// 5) 版本一致性（直接调用官方脚本，解析其结论）
{
  let ok = false, detail = '未执行';
  try {
    const out = run(path.join('..', 'scripts', 'version.js'));
    ok = /is consistent/.test(out);
    detail = out.trim().split('\n').slice(-1)[0];
  } catch (e) {
    detail = 'version.js 失败: ' + ((e.stdout || '') + (e.message || '')).trim().slice(0, 120);
  }
  add('版本一致性', detail || (pkg.version + ' consistent'), ok);
}

// 6) 包结构：main/browser/types/bin/exports/files 指向的文件都在
{
  const problems = [];
  const need = [pkg.main, pkg.browser, pkg.types].filter(Boolean);
  for (const [name, p] of Object.entries(pkg.bin || {})) need.push(p);
  for (const p of need) if (!exists(p)) problems.push(p);
  let exportCount = 0;
  for (const [key, val] of Object.entries(pkg.exports || {})) {
    const targets = typeof val === 'string' ? [val] : Object.values(val);
    for (const t of targets) {
      if (typeof t !== 'string') continue;
      exportCount++;
      if (t.includes('*')) { if (!exists(t.split('*')[0])) problems.push(key + ' -> ' + t); }
      else if (!exists(t)) problems.push(key + ' -> ' + t);
    }
  }
  for (const f of pkg.files || []) {
    if (f.includes('*')) continue;
    if (!exists(f)) problems.push('files: ' + f);
  }
  add('包结构', exportCount + ' 个 exports 目标 / ' + (pkg.files || []).length + ' 个 files 条目' +
    (problems.length ? '  缺失: ' + problems.slice(0, 3).join(', ') : '  全部存在'),
    problems.length === 0);
}

// 7) 构建产物：版本标记、双版 VERSION、CSS 括号平衡、体积
{
  const problems = [], sizes = {};
  for (const f of ['upkram-all.js', 'upkram-ni.js']) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    sizes[f] = (Buffer.byteLength(s) / 1024).toFixed(1) + 'KB';
    const m = s.match(/\/\*!upkram-version="(\d+\.\d+\.\d+)"\*\//);
    if (!m) problems.push(f + ' 缺版本标记');
    else if (m[1] !== pkg.version) problems.push(f + ' 版本 ' + m[1] + ' ≠ ' + pkg.version);
  }
  for (const f of ['upkram-all.css', 'upkram-fa.css', 'upkram-nofa.css']) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const a = (s.match(/\{/g) || []).length, b = (s.match(/\}/g) || []).length;
    if (a !== b) problems.push(f + ' 花括号不平衡 ' + a + '/' + b);
    sizes[f] = (Buffer.byteLength(s) / 1024).toFixed(1) + 'KB';
  }
  let apiKeys = 0;
  try {
    const A = require(path.join(ROOT, 'upkram-all.js'));
    const N = require(path.join(ROOT, 'upkram-ni.js'));
    apiKeys = Object.keys(A).length;
    if (A.VERSION !== pkg.version || N.VERSION !== pkg.version) problems.push('运行时 VERSION 与 package.json 不一致');
    // ni 版是 all 版的无交互子集：允许 all 多出浏览器专属 API，但 ni 不得出现 all 没有的键，
    // 且两版必须共享全部核心 API。
    const ak = Object.keys(A), nk = Object.keys(N);
    const extraInNi = nk.filter((k) => !ak.includes(k));
    if (extraInNi.length) problems.push('ni 出现 all 没有的键: ' + extraInNi.join(','));
    const CORE = ['VERSION', 'renderMarkdown', 'renderMarkdownWithMeta', 'validate', 'validateSecurity',
      'parseToAst', 'tokenizeInline', 'lintMarkdown', 'countWords', 'markdownToPlainText',
      'usePlugin', 'listPlugins'];
    const missingCore = CORE.filter((k) => !ak.includes(k) || !nk.includes(k));
    if (missingCore.length) problems.push('核心 API 缺失: ' + missingCore.join(','));
    if (typeof A.renderMarkdown !== 'function' || typeof N.renderMarkdown !== 'function') problems.push('renderMarkdown 缺失');
  } catch (e) { problems.push('加载构建失败: ' + e.message); }
  add('构建产物', 'all ' + sizes['upkram-all.js'] + ' / ni ' + sizes['upkram-ni.js'] +
    ' / CSS ' + sizes['upkram-all.css'] + '+' + sizes['upkram-fa.css'] + '+' + sizes['upkram-nofa.css'] +
    '  API ' + apiKeys + (problems.length ? '  问题: ' + problems.slice(0, 2).join('; ') : ''),
    problems.length === 0);
}

// 8) 文档：全部手册可渲染 + 相对链接/锚点/GitHub 绝对链接无失效
function slug(t) {
  return t.replace(/`/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
}
function anchorsOf(rel) {
  const set = new Set();
  let fence = null;
  for (const l of fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n')) {
    const f = l.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (f) { fence = fence === null ? f[1][0] : (f[1][0] === fence ? null : fence); continue; }
    if (fence) continue;
    const m = l.match(/^#{1,6}\s+(.*)$/);
    if (m) set.add(slug(m[1]));
  }
  return set;
}
function walkDocs(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkDocs(p, acc);
    else if (e.name.endsWith('.md')) acc.push(path.relative(ROOT, p).replace(/\\/g, '/'));
  }
  return acc;
}
{
  const files = ['README.md'].concat(walkDocs(path.join(ROOT, 'docs', 'manual'), []));
  const cache = {};
  const anchors = (f) => (cache[f] = cache[f] || anchorsOf(f));
  let checked = 0, rendered = 0, renderFail = 0;
  const bad = [];
  const U = require(path.join(ROOT, 'upkram-all.js'));
  for (const f of files) {
    try { U.renderMarkdown(fs.readFileSync(path.join(ROOT, f), 'utf8'), { preset: 'commonmark' }); rendered++; }
    catch (e) { renderFail++; bad.push('渲染失败 ' + f + ': ' + e.message); }
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    let fence = null;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const fm = l.match(/^\s{0,3}(`{3,}|~{3,})/);
      if (fm) { fence = fence === null ? fm[1][0] : (fm[1][0] === fence ? null : fence); continue; }
      if (fence) continue;
      const clean = l.replace(/`[^`]*`/g, '');
      const re = /\]\(([^)\s]+)\)/g;
      let m;
      while ((m = re.exec(clean))) {
        const link = m[1];
        if (/^(https?:|mailto:)/.test(link)) {
          if (!link.startsWith(BLOB)) continue;
          const [p, a] = link.slice(BLOB.length).split('#');
          checked++;
          if (!exists(p)) bad.push(f + ':' + (i + 1) + ' 文件不存在 ' + p);
          else if (a && p.endsWith('.md') && !anchors(p).has(a)) bad.push(f + ':' + (i + 1) + ' 锚点不存在 ' + p + '#' + a);
          continue;
        }
        if (link.startsWith('#')) {
          checked++;
          if (!anchors(f).has(link.slice(1))) bad.push(f + ':' + (i + 1) + ' 自身锚点不存在 ' + link);
          continue;
        }
        const [p, a] = link.split('#');
        const target = path.relative(ROOT, path.resolve(path.dirname(path.join(ROOT, f)), p)).replace(/\\/g, '/');
        checked++;
        if (!exists(target)) bad.push(f + ':' + (i + 1) + ' 文件不存在 ' + link);
        else if (a && target.endsWith('.md') && !anchors(target).has(a)) bad.push(f + ':' + (i + 1) + ' 锚点不存在 ' + link);
      }
    }
  }
  add('文档渲染与链接', files.length + ' 个文件渲染 ' + rendered + '/' + files.length +
    '  ' + checked + ' 个链接' + (bad.length ? '  ' + bad.length + ' 处失效: ' + bad.slice(0, 2).join(' | ') : '  0 失效'),
    bad.length === 0 && renderFail === 0);
}

// 9) 文档 lint（快，顺带跑）
{
  let ok = true, detail = 'OK';
  try {
    const out = run('lint-readme.js');
    const m = out.match(/共\s*(\d+)\s*处问题/);
    if (m && Number(m[1]) > 0) { ok = false; detail = m[1] + ' 处问题'; }
  } catch (e) { ok = false; detail = 'lint-readme 失败'; }
  add('README lint', detail, ok);
}

// 10) 类型声明编译（tsc --noEmit）
{
  let ok = true, detail = 'upkram.d.ts 可编译，公开 API 签名匹配';
  try {
    // 直接调 tsc 的 JS 入口，避开 Windows 下 .cmd 不能 execFileSync 的问题。
    const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
    cp.execFileSync(process.execPath, [tsc, '--project', path.join(ROOT, 'tsconfig.json')], {
      cwd: ROOT, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (e) {
    ok = false;
    detail = 'tsc 失败: ' + [e.stdout, e.stderr, e.message].filter(Boolean).join(' ').trim().slice(0, 180);
  }
  add('类型声明', detail, ok);
}

// ---------------------------------------------------------------- 输出

const failed = rows.filter((r) => !r.ok);
const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
const mode = QUICK ? '快速' : (ONLY ? '仅 ' + ONLY : '全量');

if (AS_JSON) {
  console.log(JSON.stringify({ version: pkg.version, mode, elapsedSec: Number(elapsed),
    pass: rows.length - failed.length, fail: failed.length, rows }, null, 2));
} else {
  function w(s) { let n = 0; for (const c of s) n += /[\u2E80-\u9FFF\uFF00-\uFFEF]/.test(c) ? 2 : 1; return n; }
  function pad(s, n) { return s + ' '.repeat(Math.max(1, n - w(s))); }
  console.log('\nUpKram 一键测试  ·  v' + pkg.version + '  ·  ' + mode + '  ·  ' + new Date().toLocaleString('zh-CN'));
  console.log('');
  console.log('  ' + pad('检查项', 22) + pad('结果', 66) + '判定');
  console.log('  ' + '-'.repeat(94));
  for (const r of rows) {
    console.log('  ' + pad(r.name, 22) + pad(r.detail, 66) + (r.ok ? 'PASS' : 'FAIL'));
  }
  console.log('  ' + '-'.repeat(94));
  console.log('  耗时 ' + elapsed + 's   PASS ' + (rows.length - failed.length) + ' / FAIL ' + failed.length);
  if (failed.length) {
    console.log('\n  失败项：');
    failed.forEach((r) => console.log('   - ' + r.name + ': ' + r.detail));
  }
  console.log('');
}

process.exitCode = failed.length ? 1 : 0;
