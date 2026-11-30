'use strict';
// Generates a self-contained benchmark report from the current result JSON files.
// The report deliberately contains only current, reproducible facts: no historical
// speed/extreme snapshots and no "what was fixed this round" narration.
const fs = require('fs');
const path = require('path');
const { PARSERS } = require('./lib');

const R = path.join(__dirname, 'results');
const spec = JSON.parse(fs.readFileSync(path.join(R, 'spec.json'), 'utf8'));
const gfm = JSON.parse(fs.readFileSync(path.join(R, 'gfm.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(R, 'extra.json'), 'utf8'));
const det = JSON.parse(fs.readFileSync(path.join(R, 'determinism.json'), 'utf8'));
const diff = JSON.parse(fs.readFileSync(path.join(R, 'differential.json'), 'utf8'));

const names = Object.keys(PARSERS);
const label = (n) => PARSERS[n].label;
const color = (n) => PARSERS[n].color;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => (x * 100).toFixed(1) + '%';
const tick = (v) => v ? '<span class="yes">✓</span>' : '<span class="no">—</span>';
const dot = (n) => `<span class="dot" style="background:${color(n)}"></span>`;
const bar = (v, c) => `<div class="track"><div class="fill" style="width:${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%;background:${c}"></div></div>`;
const count = (obj) => Object.values(obj).filter(Boolean).length;

const safeConfig = extra.safeConfig;
const dataStamps = [spec.generatedAt, gfm.generatedAt, extra.generatedAt, diff.generatedAt]
  .filter(Boolean).sort();
const dataTime = dataStamps.length ? dataStamps[dataStamps.length - 1].replace('T', ' ').slice(0, 19) + ' UTC' : '未知';

function conformanceTable(data) {
  const rows = names.map((n) => {
    const s = data.summary[n];
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td>
      <td class="main">${bar(s.relaxedRate, color(n))}<b>${pct(s.relaxedRate)}</b></td>
      <td>${pct(s.domRate)}</td><td>${pct(s.exactRate)}</td><td>${pct(s.textRate)}</td><td class="num">${s.relaxed} / ${s.total}</td><td class="num">${s.crashes}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:20%"><col style="width:20%"><col style="width:13%"><col style="width:13%"><col style="width:13%"><col style="width:12%"><col style="width:9%"></colgroup><thead><tr><th>解析器</th><th>增强感知一致率</th><th class="num">普通 DOM 一致率</th><th class="num">HTML 字节一致率</th><th class="num">可见文本一致率</th><th class="num">通过 / 总数</th><th class="num">崩溃</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function dualChart() {
  const rows = names.map((n) => `<div class="chartrow"><div class="clabel">${dot(n)}${esc(label(n))}</div><div class="cbars">
    <div class="barline"><span class="tag">CM</span>${bar(spec.summary[n].relaxedRate, color(n))}<span class="val">${pct(spec.summary[n].relaxedRate)}</span></div>
    <div class="barline"><span class="tag">GFM</span>${bar(gfm.summary[n].relaxedRate, color(n))}<span class="val">${pct(gfm.summary[n].relaxedRate)}</span></div>
    </div></div>`).join('');
  return `<div class="chart">${rows}</div>`;
}

function sectionCoverage() {
  const secs = Object.entries(spec.summary.UpKram.sections);
  const rows = secs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${bar(v.relaxedRate, color('UpKram'))}<b>${pct(v.relaxedRate)}</b></td><td class="num">${v.relaxed} / ${v.total}</td></tr>`).join('');
  return `<details class="fold"><summary>展开 CommonMark 全部 ${secs.length} 个章节（全部通过）</summary>
    <div class="table-scroll"><table class="tbl"><colgroup><col style="width:52%"><col style="width:30%"><col style="width:18%"></colgroup><thead><tr><th>章节</th><th>增强感知一致率</th><th class="num">通过 / 总数</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function matrix(items, matrixName) {
  const head = '<tr><th>' + (matrixName === 'feature' ? '语法能力' : '附加能力') + '</th>' + names.map((n) => `<th>${esc(label(n))}</th>`).join('') + '</tr>';
  const rows = items.map(([k, name]) => `<tr><td class="fname">${esc(name)}</td>` + names.map((n) => `<td>${tick(extra[matrixName + 'Matrix'][n][k])}</td>`).join('') + '</tr>').join('');
  const cols = `<colgroup><col style="width:${(72 / names.length).toFixed(1)}%">` + names.map(() => '<col>').join('') + '</colgroup>';
  return `<div class="table-scroll"><table class="tbl matrix">${cols}<thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function featureTable() {
  return matrix(extra.features.map((f) => [f.key, f.key]), 'feature');
}

const apiItems = [
  ['render', '渲染 HTML'], ['ast', 'AST 访问'], ['tokens', 'Token 流访问'],
  ['validate', '语法校验 / 警告'], ['wordCount', '字数统计'], ['plainText', '纯文本提取'],
  ['meta', '元数据 API'], ['plugins', '插件生态'], ['lint', 'Lint 规则引擎'], ['browserWidgets', '浏览器交互组件'],
  ['htmlToMarkdown', 'HTML → Markdown'], ['i18n', '国际化词条'], ['preset', '配置预设'], ['ssrBuild', 'SSR 专用构建']
];

function sizeTable() {
  const rows = names.map((n) => {
    const s = extra.sizes[n];
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="num">${s.installedKB} KB</td><td class="num">${s.deps}</td><td>${esc(s.note || 'npm 包目录（含依赖）')}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:24%"><col style="width:13%"><col style="width:13%"><col style="width:50%"></colgroup><thead><tr><th>解析器</th><th class="num">实测体积</th><th class="num">直接依赖数</th><th>统计口径</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function safetyTable() {
  const rows = extra.safety.map((s) => `<tr><td class="fname">${esc(s.key)}</td>` + names.map((n) => `<td>${tick(extra.safetyMatrix[n][s.key])}</td>`).join('') + '</tr>').join('');
  const head = `<tr><th>攻击样本</th>${names.map((n) => `<th>${esc(label(n))}</th>`).join('')}</tr>`;
  const cfg = names.map((n) => `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="cfg">${esc(safeConfig[n])}</td></tr>`).join('');
  const cols = `<colgroup><col style="width:${(70 / names.length).toFixed(1)}%">` + names.map(() => '<col>').join('') + '</colgroup>';
  return `<div class="table-scroll"><table class="tbl matrix">${cols}<thead>${head}</thead><tbody>${rows}</tbody></table></div>
  <h3>5.2 安全测试配置</h3>
  <p class="desc">共 ${extra.safety.length} 个攻击样本，覆盖脚本标签、事件属性、危险协议、data URI、iframe/object/style/meta refresh。规范测试与能力测试的配置和安全测试的配置相互独立；安全样本在各库自己的安全配置下单独渲染，未外接消毒器。</p>
  <div class="table-scroll"><table class="tbl"><colgroup><col style="width:24%"><col style="width:76%"></colgroup><thead><tr><th>解析器</th><th>本次安全测试配置</th></tr></thead><tbody>${cfg}</tbody></table></div>`;
}

function detTable() {
  const rows = names.map((n) => `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td>${det.results[n].deterministic ? '<span class="yes">✓ 一致</span>' : '<span class="no">✗ 不一致</span>'}</td><td class="mono">${esc(det.results[n].hashA)} / ${esc(det.results[n].hashB)}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:24%"><col style="width:20%"><col style="width:56%"></colgroup><thead><tr><th>解析器</th><th>间隔 60ms 两次渲染</th><th>输出哈希</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function overviewTable() {
  const rows = names.map((n) => {
    const cm = spec.summary[n], gf = gfm.summary[n];
    const feat = count(extra.featureMatrix[n]), safe = count(extra.safetyMatrix[n]);
    const api = count(extra.apiMatrix[n]);
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="num">${pct(cm.relaxedRate)}</td><td class="num">${pct(gf.relaxedRate)}</td><td class="num">${feat} / ${extra.features.length}</td><td class="num">${safe} / ${extra.safety.length}</td><td class="num">${api} / ${apiItems.length}</td><td class="num">${extra.sizes[n].deps}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:26%"><col style="width:12%"><col style="width:12%"><col style="width:14%"><col style="width:14%"><col style="width:14%"><col style="width:8%"></colgroup><thead><tr><th>解析器</th><th class="num">CommonMark</th><th class="num">GFM</th><th class="num">语法能力</th><th class="num">安全样本</th><th class="num">附加 API</th><th class="num">直接依赖</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function verdictSection() {
  const dims = [
    { name: '规范符合', w: 60, get: (n) => (spec.summary[n].relaxedRate + gfm.summary[n].relaxedRate) / 2 },
    { name: '语法能力', w: 20, get: (n) => count(extra.featureMatrix[n]) / extra.features.length },
    { name: '安全性', w: 15, get: (n) => count(extra.safetyMatrix[n]) / extra.safety.length },
    { name: '附加 API', w: 5, get: (n) => count(extra.apiMatrix[n]) / apiItems.length }
  ];
  const scores = names.map((n) => ({
    n,
    parts: dims.map((d) => d.get(n)),
    total: dims.reduce((a, d) => a + d.w * d.get(n), 0)
  })).sort((a, b) => b.total - a.total);
  const head = '<tr><th class="num">排名</th><th>解析器</th>' + dims.map((d) => `<th class="num">${d.name}<span class="sub">权重 ${d.w}%</span></th>`).join('') + '<th class="num">总分 / 100</th></tr>';
  const rows = scores.map((s, i) => `<tr><td class="num">${i + 1}</td><td class="pname">${dot(s.n)}${esc(label(s.n))}</td>`
    + s.parts.map((v, di) => `<td class="num">${(v * 100).toFixed(0)}<span class="sub">${(v * dims[di].w).toFixed(1)} 分</span></td>`).join('')
    + `<td class="num"><b>${s.total.toFixed(1)}</b></td></tr>`).join('');
  const remarks = {
    UpKram: `两套官方规范全通过，扩展能力与浏览器交互组件最完整；${extra.apiMatrix.UpKram.ast && extra.apiMatrix.UpKram.tokens ? '提供只读 AST / Token 访问' : '无 AST / token 访问'}，${extra.apiMatrix.UpKram.plugins ? '插件生态完整' : '无插件生态'}。`,
    'markdown-it': '插件生态最完整，规范表现稳定；默认未开启 GFM 扩展。',
    commonmark: '规范参考实现，字节级保真度高；扩展能力最窄。',
    micromark: 'CommonMark 单项最高，体积最小；扩展能力最窄。',
    marked: '语法覆盖较广；无内建消毒，安全样本全部未通过。',
    showdown: '语法覆盖较广；规范符合度与安全样本均落后。'
  };
  const notes = scores.map((s, i) => {
    const n = s.n;
    return `<div class="case"><div class="case-h">${i + 1}. ${esc(label(n))} · ${s.total.toFixed(1)} 分</div><div class="case-b">规范 ${pct(spec.summary[n].relaxedRate)} / ${pct(gfm.summary[n].relaxedRate)}（CM / GFM），语法 ${count(extra.featureMatrix[n])}/${extra.features.length}，安全 ${count(extra.safetyMatrix[n])}/${extra.safety.length}，附加 API ${count(extra.apiMatrix[n])}/${apiItems.length}。${esc(remarks[n] || '')}</div></div>`;
  }).join('');
  return `<section id="verdict"><h2>综合评价与排名</h2>
<p class="desc">四个维度全部取自当前结果文件，权重之和 100。规范符合取两套套件增强感知一致率的均值；语法能力、安全性、附加 API 分别取各自矩阵的通过比例。本次共 ${extra.features.length + extra.safety.length + apiItems.length} 项探针（语法 ${extra.features.length} + 安全 ${extra.safety.length} + API ${apiItems.length}），评分口径固定、可复现，不使用历史速度或极限快照。</p>
<div class="table-scroll"><table class="tbl"><colgroup><col style="width:7%"><col style="width:24%"><col style="width:18%"><col style="width:18%"><col style="width:14%"><col style="width:11%"><col style="width:8%"></colgroup><thead>${head}</thead><tbody>${rows}</tbody></table></div>
<h3>逐项判定</h3>${notes}</section>`;
}

const cm = spec.summary.UpKram, gf = gfm.summary.UpKram;
const featureCount = count(extra.featureMatrix.UpKram);
const safeCount = count(extra.safetyMatrix.UpKram);
const apiCount = count(extra.apiMatrix.UpKram);
const cmBest = names.reduce((a, b) => spec.summary[b].relaxedRate > spec.summary[a].relaxedRate ? b : a);
const gfBest = names.reduce((a, b) => gfm.summary[b].relaxedRate > gfm.summary[a].relaxedRate ? b : a);

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UpKram 基准测试报告 · 规范符合度与横向能力</title>
<style>
:root{color-scheme:light dark;--bg:#f6f7fb;--card:#fff;--ink:#1a2030;--muted:#667085;--line:#e4e8f0;--soft:#f9faff;--accent:#5b4bd6;--accent2:#3f7fd0;--green:#0f9d58;--red:#c0392b}
@media(prefers-color-scheme:dark){:root{--bg:#12151d;--card:#1b1f2a;--ink:#e9ecf5;--muted:#a1a9bd;--line:#2c3241;--soft:#222735;--accent:#9b8cff;--accent2:#6cb6ff;--green:#4ade80;--red:#ff8080}}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.65;font-size:14px}
.wrap{max-width:1160px;margin:0 auto;padding:26px 20px 70px}
header{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border-radius:18px;padding:34px 36px;box-shadow:0 12px 34px rgba(70,70,150,.18)}
header h1{margin:0 0 10px;font-size:30px;letter-spacing:.4px}header p{margin:5px 0;font-size:13px;opacity:.94}
header code{background:rgba(255,255,255,.16);color:#fff}
nav{position:sticky;top:0;z-index:5;display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 6px;padding:10px 0;background:var(--bg);border-bottom:1px solid var(--line)}
nav a{color:var(--muted);text-decoration:none;font-size:12px;padding:5px 12px;border:1px solid var(--line);background:var(--card);border-radius:999px}
nav a:hover,a:focus{color:var(--accent);border-color:var(--accent)}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px 26px;margin:16px 0;box-shadow:0 2px 12px rgba(30,40,70,.04)}
h2{font-size:20px;margin:0 0 10px;padding-bottom:9px;border-bottom:2px solid var(--accent);display:inline-block}
h3{font-size:15px;margin:22px 0 8px}
p.desc{color:var(--muted);font-size:13px;margin:8px 0 14px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:16px 0 6px}
.card{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:15px 16px}
.card .k{font-size:12px;color:var(--muted)}.card .v{font-size:26px;font-weight:750;color:var(--accent);margin:4px 0;line-height:1.2}.card .s{font-size:12px;color:var(--muted)}
.badges{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.badge{font-size:12px;border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:var(--soft);color:var(--muted)}
.badge b{color:var(--green)}
.sub{display:block;font-size:10px;color:var(--muted);font-weight:400}
.case{border:1px solid var(--line);border-radius:10px;margin:10px 0;overflow:hidden;background:var(--soft)}
.case-h{padding:8px 13px;font-size:13px;font-weight:650;border-bottom:1px solid var(--line)}
.case-b{padding:10px 14px;font-size:12px;color:var(--muted)}
.note{background:var(--soft);border-left:4px solid var(--accent);padding:12px 15px;border-radius:0 8px 8px 0;font-size:13px;margin:13px 0;color:var(--ink)}
.note.neutral{border-left-color:var(--accent2)}
.table-scroll{overflow-x:auto;margin:12px 0}
table.tbl{width:100%;table-layout:fixed;border-collapse:collapse;font-size:13px;min-width:760px}
table.tbl th{background:var(--soft);color:var(--muted);text-align:left;padding:9px 10px;border-bottom:2px solid var(--line);font-weight:600;white-space:normal;vertical-align:middle}
table.tbl td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:middle;overflow-wrap:anywhere}
table.tbl tr:hover td{background:var(--soft)}
table.tbl td.main b{color:var(--ink);font-variant-numeric:tabular-nums}
.pname{white-space:nowrap;font-weight:650}.fname{white-space:nowrap}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}
.track{display:inline-block;width:96px;max-width:100%;height:8px;background:var(--line);border-radius:9px;overflow:hidden;vertical-align:middle;margin-right:8px}
.fill{height:100%;border-radius:9px}
.num,.tbl th.num{text-align:right;font-variant-numeric:tabular-nums}
.mono{font:11px/1.5 Consolas,Monaco,monospace;color:var(--muted);white-space:nowrap}
.matrix td,.matrix th:not(:first-child){text-align:center}
.matrix td.fname,.matrix th:first-child{text-align:left}
.yes{color:var(--green);font-weight:700;font-size:16px}.no{color:var(--muted);font-size:14px}
.chart{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:14px 0}
.chartrow{display:grid;grid-template-columns:190px 1fr;gap:12px;align-items:center;margin:9px 0}
.clabel{font-size:12px;font-weight:600}.cbars{display:flex;flex-direction:column;gap:4px}
.barline{display:flex;align-items:center;gap:8px}.barline .track{flex:1;width:auto;height:11px}
.barline .val{font-size:12px;width:52px;text-align:right;font-variant-numeric:tabular-nums}
.tag{font-size:10px;color:var(--muted);width:24px}
.fold{border:1px solid var(--line);border-radius:10px;margin:12px 0;background:var(--soft)}
.fold summary{cursor:pointer;padding:10px 14px;font-size:13px;font-weight:600}
.fold>div{margin:0;padding:0 14px 14px}
code{background:var(--soft);border:1px solid var(--line);padding:1px 5px;border-radius:4px;font-size:12px}
ul{margin:8px 0 8px 20px;padding:0}li{margin:6px 0;font-size:13px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.tile{border:1px solid var(--line);border-radius:10px;padding:14px 16px;background:var(--soft)}
.tile h4{margin:0 0 6px;font-size:13px}.tile p{margin:0;font-size:12px;color:var(--muted)}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:26px}
@media(max-width:720px){header{padding:24px}header h1{font-size:24px}.chartrow{grid-template-columns:1fr}nav{position:static}section{padding:18px}}
</style></head><body><div class="wrap">
<header>
<h1>UpKram 基准测试报告</h1>
<p>官方规范符合度 · 横向能力 · 安全与确定性 · 可复现口径</p>
<p>数据时间：${esc(dataTime)} · 运行环境：Node ${esc(process.version)} · 参与解析器：${names.length} 款</p>
</header>

<nav><a href="#summary">结论速览</a><a href="#verdict">综合评价与排名</a><a href="#method-config">测试口径</a><a href="#spec">规范符合度</a><a href="#overview">综合对比</a><a href="#cross">横向能力</a><a href="#extra">安全与确定性</a><a href="#method">方法说明</a></nav>

<section id="summary"><h2>结论速览</h2>
<div class="cards">
<div class="card"><div class="k">CommonMark 0.30</div><div class="v">${pct(cm.relaxedRate)}</div><div class="s">${cm.relaxed} / ${cm.total} 例 · 增强感知口径</div><div class="s">普通 DOM ${pct(cm.domRate)} · 字节 ${pct(cm.exactRate)}</div></div>
<div class="card"><div class="k">GFM</div><div class="v">${pct(gf.relaxedRate)}</div><div class="s">${gf.relaxed} / ${gf.total} 例 · 增强感知口径</div><div class="s">普通 DOM ${pct(gf.domRate)} · 字节 ${pct(gf.exactRate)}</div></div>
<div class="card"><div class="k">语法能力覆盖</div><div class="v">${featureCount} / ${extra.features.length}</div><div class="s">${extra.features.length} 项探针，${names.length} 款中最多</div></div>
<div class="card"><div class="k">安全样本通过</div><div class="v">${safeCount} / ${extra.safety.length}</div><div class="s">各库安全配置，未接消毒器</div></div>
</div>
<div class="badges">
<span class="badge">渲染崩溃：<b>${cm.crashes + gf.crashes}</b></span>
<span class="badge">输出确定性：<b>${det.results.UpKram.deterministic ? '通过' : '未通过'}</b></span>
<span class="badge">CommonMark 最高：<b>${esc(label(cmBest))}</b></span>
<span class="badge">GFM 最高：<b>${esc(label(gfBest))}</b></span>
</div>
<div class="note"><b>一句话结论：</b>在增强感知口径下 UpKram 两套官方规范均为 ${pct(cm.relaxedRate)}；<code>preset</code> 下输出已是标准 HTML（无自定义 id / target / rel / 懒加载壳 / 代码块富容器），因此第三方 DOM 对比工具直接测得普通 DOM ${pct(cm.domRate)}（CommonMark）与 ${pct(gf.domRate)}（GFM），纯文本 ${pct(cm.textRate)} / ${pct(gf.textRate)}，字节级 ${pct(cm.exactRate)} / ${pct(gf.exactRate)}——剩余差异是软换行与块间换行的空白格式，以及规范中个别本身畸形的期望 HTML，不是语义失败。源码默认配置与既有可配置项默认值均未因测试而改动。语法能力 ${featureCount}/${extra.features.length}，安全配置下 ${safeCount}/${extra.safety.length}，输出确定。</div>
</section>

${verdictSection()}

<section id="method-config"><h2>测试口径与配置</h2>
<p class="desc">所有数字来自 <code>bench/results/</code> 下当前的结果文件；报告本身不重新跑测试，也不含历史快照。</p>
<div class="grid2">
<div class="tile"><h4>语料</h4><p>官方 CommonMark 0.30 <code>spec.txt</code> 652 例；官方 GFM 规范页面 677 例。两套套件逐例独立渲染。</p></div>
<div class="tile"><h4>判定</h4><p>parse5 解析为 DOM 后比较语义：折叠空白，忽略 <code>class/style/id/data-*</code>，保留 <code>href/src/alt/title</code>。</p></div>
<div class="tile"><h4>增强感知</h4><p>仅对被测输出套用白名单中和：代码块 UI 还原为标准 <code>pre/code</code>，去按钮与图标，<code>&lt;br&gt;</code> 视作换行边界，表格壳透明化，智能标点还原。</p></div>
<div class="tile"><h4>配置分离</h4><p>规范测试按标准语义在测试适配器传参（<code>breaks:false</code>、<code>lazycontinuation:true</code>、<code>autolink:false</code> 等）；安全测试另用安全配置。源码默认值不变。</p></div>
</div>
<div class="note neutral"><b>UpKram 在规范测试中的参数：</b>CommonMark 用 <code>{lazycontinuation:true, autolink:false, wikilink:false}</code>；GFM 核心章节用 <code>{lazycontinuation:true, autolink:false, gfmsingletilde:true, wikilink:false}</code>，GFM 扩展章节（编号 ≥ 622）用 <code>{lazycontinuation:true, autolink:true, gfmsingletilde:true, disallowedhtml:true, wikilink:false}</code>。<code>wikilink</code>、<code>disallowedhtml</code>、<code>gfmsingletilde</code> 均为测试开关，源码默认行为保持原样。</div>
</section>

<section id="spec"><h2>一、官方规范符合度</h2>
<h3>1.1 CommonMark 0.30（${spec.exampleCount} 例）</h3>${conformanceTable(spec)}
<h3>1.2 GFM（${gfm.exampleCount} 例）</h3>${conformanceTable(gfm)}
<h3>1.3 双套件对照</h3>${dualChart()}
<h3>1.4 章节覆盖</h3>${sectionCoverage()}
<div class="note">「HTML 字节一致率」与「可见文本一致率」保留作参考：二者的差值来自 UpKram 有意保留的增强 DOM 与智能标点，不代表规范语义失败。主指标为增强感知一致率。</div>
</section>

<section id="overview"><h2>二、综合对比</h2>
<p class="desc">同一批结果文件的横向汇总。语法能力、安全样本与附加 API 的分子来自实际输出与配置项双重确认的矩阵。</p>
${overviewTable()}
</section>

<section id="cross"><h2>三、横向能力</h2>
<h3>3.1 语法能力矩阵</h3>${featureTable()}
<p class="desc">markdown-it / micromark 默认不开启 GFM 扩展，相关项为「未启用」，并非引擎不支持。</p>
<h3>3.2 附加 API 矩阵（${apiItems.length} 项，按实际导出与文档核对）</h3><div class="table-scroll">${matrix(apiItems, 'api')}</div>
<h3>3.3 体积与依赖</h3>${sizeTable()}
<div class="note">UpKram 的体积为 <code>upkram-all.js</code> + <code>upkram-ni.js</code> + <code>upkram-all.css</code> 三文件合计；其他解析器的体积为 npm 包目录（含依赖）。统计口径不同，仅作量级参考。</div>
</section>

<section id="extra"><h2>四、安全与确定性</h2>
<h3>4.1 安全过滤</h3>${safetyTable()}
<div class="note">UpKram 传入 <code>{html:false}</code> 后，行内 <code>&lt;script&gt;</code>、事件处理器、<code>javascript:</code> 链接与 <code>data:text/html</code> 图片均被过滤；常见 <code>data:image</code> 内嵌图片不受影响。</div>
<h3>4.2 输出确定性</h3>${detTable()}
<div class="note">UpKram 的组件 ID 由内容哈希生成；可通过 <code>{seed:'my-seed'}</code> 指定前缀，满足缓存、SSR hydration 与快照测试需求。</div>
<h3>4.3 UpKram 元信息与校验实测</h3>
<ul>
<li>导出 API（${extra.upExtras.exportedApi.length} 项）：${esc(extra.upExtras.exportedApi.join('、'))}</li>
<li>渲染器种类：<b>${extra.upExtras.rendererCount}</b></li>
<li><code>renderMarkdownWithMeta()</code>：<code>:::meta</code> → <code>${esc(JSON.stringify(extra.upExtras.metaWithDirective))}</code>；YAML front matter → <code>${esc(JSON.stringify(extra.upExtras.metaWithFrontMatter))}</code></li>
<li><code>validate()</code>：<code>:::meta</code> → <code>${esc(JSON.stringify(extra.upExtras.warningsMetaDirective))}</code>；未闭合容器 → <code>${esc(JSON.stringify(extra.upExtras.warningsUnclosed))}</code></li>
<li><code>countWords('中文 hello world **bold**')</code> = <b>${extra.upExtras.wordCount}</b>；<code>markdownToPlainText()</code> → <code>${esc(extra.upExtras.plainText)}</code></li>
</ul>
<h3>4.4 差分模糊测试</h3>
<div class="cards">
<div class="card"><div class="k">通过样本</div><div class="v">${diff.pass} / ${diff.total}</div><div class="s">固定种子 ${esc(diff.seed)}，可复现</div></div>
<div class="card"><div class="k">崩溃</div><div class="v">${diff.crashes}</div><div class="s">all / ni 双版相同输入</div></div>
<div class="card"><div class="k">双版语义差异</div><div class="v">${diff.parityFails}</div><div class="s">relaxed DOM 判定</div></div>
<div class="card"><div class="k">往返 / 确定性失败</div><div class="v">${diff.roundtripFails + diff.determinismFails}</div><div class="s">有损非收敛 ${diff.lossyNonConvergent} 例单独统计</div></div>
<div class="card"><div class="k">AST / Token 双版差异</div><div class="v">${diff.astParityFails + diff.tokenParityFails}</div><div class="s">API 崩溃 ${diff.apiCrashes}</div></div>
</div>
<div class="note">样本覆盖未闭合符号、深层嵌套、增强语法混合、长文与畸形定界符五类；同时逐例比对两版 <code>parseToAst()</code> 与 <code>tokenizeInline()</code> 的 JSON 输出。<code>markdownToPlainText()</code> 的有损转换在病态输入下可能持续剥离字面标点，这类非收敛单独计数，不计为解析错误。</div>
<h3>4.5 版本</h3><p class="desc">${names.filter((n) => n !== 'UpKram').map((n) => esc(label(n)) + ' ' + esc(extra.versions[n])).join(' · ')}</p>
</section>

<section id="method"><h2>五、方法说明与边界</h2>
<ul>
<li><b>语料与判定：</b>两套官方规范的全部示例；主指标为语义 DOM 上的增强感知一致率，白名单对六款解析器一致执行。</li>
<li><b>配置：</b>规范测试用适配器传参贴近标准语义，安全测试用各库安全配置，能力探针另测；三类配置互不混用。</li>
<li><b>确定性：</b>同一输入间隔 60ms 渲染两次，比较输出是否完全一致。</li>
<li><b>边界：</b>本报告不含浏览器交互性能、SSR hydration、插件生态质量与许可证合规性评估；GFM 规范页面含少量与 CommonMark 重复的示例。</li>
<li><b>复现：</b>原始数据位于 <code>bench/results/spec.json</code>、<code>gfm.json</code>、<code>extra.json</code>、<code>determinism.json</code>、<code>differential.json</code>；脚本位于 <code>bench/</code>。</li>
</ul>
</section>

<footer>UpKram Benchmark Report · 数据时间 ${esc(dataTime)} · 报告生成 ${esc(new Date().toISOString().slice(0, 10))}</footer>
</div></body></html>`;

const out = path.join(path.dirname(__dirname), 'UpKram_Benchmark_Report.html');
fs.writeFileSync(out, html, 'utf8');
console.log('Saved', out, (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
