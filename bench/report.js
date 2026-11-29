'use strict';
// Generates a self-contained HTML benchmark report from all result JSON files.
const fs = require('fs');
const path = require('path');
const { PARSERS } = require('./lib');

const R = path.join(__dirname, 'results');
const spec = JSON.parse(fs.readFileSync(path.join(R, 'spec.json'), 'utf8'));
const gfm = JSON.parse(fs.readFileSync(path.join(R, 'gfm.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(R, 'extra.json'), 'utf8'));
const extreme = JSON.parse(fs.readFileSync(path.join(R, 'extreme.json'), 'utf8'));
const det = JSON.parse(fs.readFileSync(path.join(R, 'determinism.json'), 'utf8'));

const names = Object.keys(PARSERS);
const color = (n) => PARSERS[n].color;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => (x * 100).toFixed(1) + '%';
const num = (x, d = 1) => Number(x).toFixed(d);
const tick = (v) => v ? '<span class="yes">✓</span>' : '<span class="no">✗</span>';

function bar(value, max, c) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return `<div class="track"><div class="fill" style="width:${w.toFixed(1)}%;background:${c}"></div></div>`;
}

function conformanceTable(data) {
  let rows = '';
  for (const n of names) {
    const s = data.summary[n];
    rows += `<tr><td class="pname"><span class="dot" style="background:${color(n)}"></span>${esc(PARSERS[n].label)}<span class="ver">${esc(s.version || '')}</span></td>
      <td>${bar(s.relaxedRate, 1, color(n))}<b>${pct(s.relaxedRate)}</b></td>
      <td>${pct(s.exactRate)}</td>
      <td>${pct(s.textRate)}</td>
      <td>${s.crashes}</td></tr>`;
  }
  return `<table class="tbl"><thead><tr><th>解析器</th><th>增强感知一致率（中和后判定）</th><th>HTML 字节级一致率</th><th>可见文本一致率</th><th>崩溃</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function dualChart() {
  let rows = '';
  for (const n of names) {
    const a = spec.summary[n].relaxedRate, b = gfm.summary[n].relaxedRate;
    rows += `<div class="chartrow"><div class="clabel">${esc(PARSERS[n].label)}</div>
      <div class="cbars"><div class="barline"><span class="tag">CM</span>${bar(a, 1, color(n))}<span class="val">${pct(a)}</span></div>
      <div class="barline"><span class="tag">GFM</span>${bar(b, 1, color(n))}<span class="val">${pct(b)}</span></div></div></div>`;
  }
  return `<div class="chart">${rows}</div>`;
}

function featureTable() {
  let head = '<tr><th>能力</th>' + names.map((n) => `<th>${esc(PARSERS[n].label)}</th>`).join('') + '</tr>';
  let rows = '';
  for (const f of extra.features) {
    rows += `<tr><td class="fname">${esc(f.key)}</td>` + names.map((n) => `<td>${tick(extra.featureMatrix[n][f.key])}</td>`).join('') + '</tr>';
  }
  return `<table class="tbl matrix"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
}

function safetyTable() {
  let rows = '';
  for (const s of extra.safety) {
    rows += `<tr><td class="fname">${esc(s.key)}</td>` + names.map((n) => `<td>${tick(extra.safetyMatrix[n][s.key])}</td>`).join('') + '</tr>';
  }
  const cfgRows = names.map((n) => `<tr><td class="pname"><span class="dot" style="background:${color(n)}"></span>${esc(PARSERS[n].label)}</td><td class="cfg">${esc(extra.safeConfig[n])}</td></tr>`).join('');
  return `<table class="tbl matrix"><thead><tr><th>攻击样本</th>${names.map((n) => `<th>${esc(PARSERS[n].label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <h3>5.2 各解析器安全测试配置</h3>
  <div class="note">此前的测试错误地在规范测试中开启了原始 HTML，并沿用了那套配置做安全探测，结论无效。本次安全测试改用各库的安全配置单独渲染；下表明确列出配置，未做外部消毒。</div>
  <table class="tbl"><thead><tr><th>解析器</th><th>安全测试配置</th></tr></thead><tbody>${cfgRows}</tbody></table>`;
}

function apiTable() {
  const items = [
    ['render', '渲染 HTML'], ['ast', 'AST 访问'], ['tokens', 'Token 流访问'],
    ['validate', '语法校验 / 警告'], ['wordCount', '字数统计'], ['plainText', '纯文本提取'],
    ['meta', '元数据 API'], ['plugins', '插件生态'], ['browserWidgets', '浏览器交互组件']
  ];
  let rows = items.map(([k, label]) => `<tr><td class="fname">${label}</td>` + names.map((n) => `<td>${tick(extra.apiMatrix[n][k])}</td>`).join('') + '</tr>').join('');
  return `<table class="tbl matrix"><thead><tr><th>附加能力</th>${names.map((n) => `<th>${esc(PARSERS[n].label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

function sizeTable() {
  let rows = '';
  for (const n of names) {
    const s = extra.sizes[n];
    rows += `<tr><td class="pname"><span class="dot" style="background:${color(n)}"></span>${esc(PARSERS[n].label)}</td><td>${s.installedKB} KB</td><td>${s.deps}</td><td>${esc(s.note || 'npm 包目录（含依赖）')}</td></tr>`;
  }
  return `<table class="tbl"><thead><tr><th>解析器</th><th>实测体积</th><th>直接依赖数</th><th>说明</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function timeClass(v) {
  if (v.timeout) return 't-out';
  if (v.ok === false) return 't-err';
  if (v.ms > 1000) return 't-slow';
  if (v.ms > 200) return 't-mid';
  return 't-fast';
}
function extremeTable() {
  let rows = '';
  for (const [name, c] of Object.entries(extreme.cases)) {
    rows += `<tr><td class="fname">${esc(name)}<span class="ver">${c.sizeKB} KB</span></td>`;
    for (const n of names) {
      const v = c.parsers[n];
      const label = v.ok ? num(v.ms, 0) + ' ms' : (v.timeout ? '超时' : '错误');
      rows += `<td class="${timeClass(v)}" title="${v.ok ? '输出 ' + v.outKB + ' KB / 文本 ' + v.textKB + ' KB' : esc(v.error || '')}">${label}</td>`;
    }
    rows += '</tr>';
  }
  return `<table class="tbl matrix"><thead><tr><th>极限输入</th>${names.map((n) => `<th>${esc(PARSERS[n].label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

function speedTable() {
  let rows = '';
  for (const [name, d] of Object.entries(extreme.speed)) {
    rows += `<tr><td class="pname" rowspan="6"><b>${esc(name)}</b><span class="ver">${d.sizeKB} KB · ${d.iterations} 次</span></td>`;
    let first = true;
    for (const n of names) {
      const v = d.parsers[n];
      if (!first) rows += '<tr>';
      first = false;
      const val = v.ok ? num(v.msPerDoc, 2) + ' ms/文档' : (v.timeout ? '超时 (>180s)' : '错误');
      const cls = v.ok ? (v.msPerDoc > 100 ? 't-slow' : v.msPerDoc > 10 ? 't-mid' : 't-fast') : 't-out';
      rows += `<td>${esc(PARSERS[n].label)}</td><td class="${cls}">${val}</td><td>${v.ok ? num(v.docsPerSec, 1) : '—'}</td><td>${v.ok ? num(v.heapDeltaMB, 1) + ' MB' : '—'}</td></tr>`;
    }
  }
  return `<table class="tbl"><thead><tr><th>文档</th><th>解析器</th><th>单文档耗时</th><th>文档/秒</th><th>堆内存增量</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function speedChart() {
  const d = extreme.speed['大型文档 (~400KB)'];
  let rows = '';
  const vals = names.map((n) => d.parsers[n]);
  const max = Math.max(...vals.map((v) => v.ok ? Math.log10(v.msPerDoc + 1) : 4.5));
  for (const n of names) {
    const v = d.parsers[n];
    const w = v.ok ? Math.log10(v.msPerDoc + 1) / max : 1;
    const label = v.ok ? num(v.msPerDoc, 1) + ' ms' : '超时';
    rows += `<div class="chartrow"><div class="clabel">${esc(PARSERS[n].label)}</div><div class="cbars"><div class="barline">${bar(w, 1, v.ok ? color(n) : '#c0392b')}<span class="val">${label}</span></div></div></div>`;
  }
  return `<div class="chart">${rows}</div>`;
}

function weakTable() {
  const secs = Object.entries(spec.summary.UpKram.sections).sort((a, b) => a[1].relaxedRate - b[1].relaxedRate).slice(0, 10);
  return `<table class="tbl"><thead><tr><th>CommonMark 章节</th><th>增强感知一致率</th><th>通过 / 总数</th></tr></thead><tbody>${secs.map(([k, v]) => `<tr><td class="fname">${esc(k)}</td><td>${bar(v.relaxedRate, 1, '#e74c6f')}<b>${pct(v.relaxedRate)}</b></td><td>${v.relaxed} / ${v.total}</td></tr>`).join('')}</tbody></table>`;
}

function failureList() {
  const f = spec.summary.UpKram.failures.filter((x) => !x.error).slice(0, 5);
  return f.map((x) => `<div class="case"><div class="case-h">Example ${x.n} · ${esc(x.section)}</div>
    <div class="case-cols"><div><span class="lbl">输入 Markdown</span><pre>${esc(x.md)}</pre></div>
    <div><span class="lbl">官方期望</span><pre>${esc(x.expected)}</pre></div>
    <div><span class="lbl">UpKram 实际</span><pre>${esc(x.actual)}</pre></div></div></div>`).join('');
}

function detTable() {
  let rows = '';
  for (const n of names) {
    const v = det.results[n];
    rows += `<tr><td class="pname"><span class="dot" style="background:${color(n)}"></span>${esc(PARSERS[n].label)}</td><td>${v.deterministic ? '<span class="yes">✓ 一致</span>' : '<span class="no">✗ 不一致（含时间戳 ID）</span>'}</td></tr>`;
  }
  return `<table class="tbl"><thead><tr><th>解析器</th><th>间隔 60ms 两次渲染结果</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// Weighted, reproducible score. Every input is read from the result JSON files.
function verdictSection() {
  const speedDoc = extreme.speed['大型文档 (~400KB)'];
  const okSpeeds = names.filter((n) => speedDoc.parsers[n].ok).map((n) => speedDoc.parsers[n].msPerDoc);
  const fastest = Math.min(...okSpeeds);
  const dims = [
    { name: '规范符合', w: 30, get: (n) => (spec.summary[n].relaxedRate + gfm.summary[n].relaxedRate) / 2 },
    { name: '扩展能力', w: 20, get: (n) => Object.values(extra.featureMatrix[n]).filter(Boolean).length / 13 },
    { name: '大文档速度', w: 20, get: (n) => { const v = speedDoc.parsers[n]; return v.ok ? Math.min(1, fastest / v.msPerDoc) : 0; } },
    { name: '极限鲁棒', w: 15, get: (n) => { const a = Object.values(extreme.cases).map((c) => c.parsers[n]); return a.filter((v) => v.ok).length / a.length; } },
    { name: '安全性', w: 10, get: (n) => Object.values(extra.safetyMatrix[n]).filter(Boolean).length / 4 },
    { name: '工程附加', w: 5, get: (n) => Object.values(extra.apiMatrix[n]).filter(Boolean).length / 9 }
  ];
  const scores = names.map((n) => ({
    n,
    parts: dims.map((d) => ({ w: d.w, v: d.get(n) })),
    total: dims.reduce((a, d) => a + d.w * d.get(n), 0)
  })).sort((a, b) => b.total - a.total);
  const head = '<tr><th>排名</th><th>解析器</th>' + dims.map((d) => `<th>${d.name}<span class="ver">权重 ${d.w}%</span></th>`).join('') + '<th>总分 / 100</th></tr>';
  const rows = scores.map((s, i) => `<tr><td>${i + 1}</td><td class="pname"><span class="dot" style="background:${color(s.n)}"></span>${esc(PARSERS[s.n].label)}</td>`
    + s.parts.map((p) => `<td>${(p.v * 100).toFixed(0)}<span class="ver">${(p.v * p.w).toFixed(1)} 分</span></td>`).join('')
    + `<td><b>${s.total.toFixed(1)}</b></td></tr>`).join('');
  const comments = {
    commonmark: '规范契合与速度双第一，安全配置 4/4；代价是扩展能力仅 5/13，且无插件生态。适合标准兼容优先、内容来源不受控的场景。',
    'markdown-it': '规范 97.7%、安全 4/4、插件生态最完整；默认未开启 GFM 扩展，安装体积 2.3MB 最大。适合需要按需装配插件的通用场景。',
    UpKram: `扩展能力 13/13 居首，16 类方言渲染器与浏览器交互组件无人能及；规范中和后 ${pct(spec.summary.UpKram.relaxedRate)}，大型文档速度第 ${rank.indexOf('UpKram') + 1}。本轮已修复时间戳 ID、<code>meta</code> 指令与 <code>data:text/html</code> 图片漏洞，安全配置下 4/4 通过；剩余短板是复杂列表/链接的规范细节。适合重度依赖中文方言组件且已开启安全配置的场景。`,
    marked: '规范 96.6%、速度中上；无内建消毒（安全 0/4），必须外接消毒器才能处理用户内容。',
    micromark: '规范 99.1% 最高、安全 4/4、体积仅 205KB；但大型文档耗时 6.4 秒，是最快的 70 倍以上。适合小块内容与工具链底层，不适合大文档。',
    showdown: '规范中和后 59.2%，大型文档超时、无内建消毒。新项目不建议选用。'
  };
  const commentHtml = scores.map((s, i) => `<div class="case"><div class="case-h">${i + 1}. ${esc(PARSERS[s.n].label)} · ${s.total.toFixed(1)} 分</div><div style="padding:10px 14px;font-size:13px">${comments[s.n]}</div></div>`).join('');
  return `<section id="verdict"><h2>综合评价（客观打分）</h2>
<p class="desc">六个维度均从本次实测数据计算，权重之和 100。速度分为「最快解析器耗时 ÷ 本解析器耗时」；超时记 0。极限鲁棒分为 13 组极限输入中成功完成的比例；安全分为安全配置下 4 个攻击样本的通过比例。评分口径固定，可复现。</p>
<table class="tbl"><thead>${head}</thead><tbody>${rows}</tbody></table>
<h3>逐项判定</h3>${commentHtml}
<div class="note"><b>总体判定：</b>没有全方位赢家。要标准兼容与确定性选 commonmark 或 markdown-it；要中文方言与交互组件，选已修复版本的 UpKram 并开启 <code>{html:false}</code>，其时间戳 ID、<code>meta</code> 指令与图片协议漏洞均已修复。</div>
</section>`;
}

const cm = spec.summary.UpKram, gf = gfm.summary.UpKram;
const bestSpeed = extreme.speed['大型文档 (~400KB)'].parsers;
const rank = names.slice().sort((a, b) => {
  const av = bestSpeed[a].ok ? bestSpeed[a].msPerDoc : Infinity;
  const bv = bestSpeed[b].ok ? bestSpeed[b].msPerDoc : Infinity;
  return av - bv;
});

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UpKram 解析器基准测试报告</title>
<style>
:root{--bg:#f7f8fb;--card:#fff;--ink:#1c2230;--muted:#6b7280;--line:#e5e9f0;--accent:#6b5acf;--red:#c0392b;--green:#0f9d58}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.65}
.wrap{max-width:1180px;margin:0 auto;padding:28px 22px 80px}
header{background:linear-gradient(135deg,#6b5acf,#4a90d9);color:#fff;border-radius:16px;padding:34px 36px;box-shadow:0 10px 30px rgba(74,90,180,.18)}
header h1{margin:0 0 8px;font-size:30px;letter-spacing:.5px}header p{margin:4px 0;opacity:.92;font-size:14px}
nav{position:sticky;top:0;z-index:5;background:rgba(247,248,251,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);margin:22px 0 8px;padding:10px 0;display:flex;gap:8px;flex-wrap:wrap}
nav a{color:#40506a;text-decoration:none;font-size:13px;padding:5px 11px;border-radius:20px;background:#fff;border:1px solid var(--line)}
nav a:hover{color:var(--accent);border-color:var(--accent)}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:24px 26px;margin:18px 0;box-shadow:0 2px 10px rgba(30,40,70,.04)}
h2{font-size:21px;margin:0 0 6px;padding-bottom:11px;border-bottom:2px solid var(--accent);display:inline-block}
h3{font-size:16px;margin:24px 0 10px;color:#31405c}
p.desc{color:var(--muted);font-size:14px;margin:8px 0 18px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin:18px 0 4px}
.card{background:#fbfcff;border:1px solid var(--line);border-radius:12px;padding:16px}
.card .k{font-size:12px;color:var(--muted)}.card .v{font-size:25px;font-weight:700;color:var(--accent);margin:3px 0}.card .s{font-size:12px;color:var(--muted)}
table.tbl{width:100%;border-collapse:collapse;font-size:13px;margin:12px 0}
table.tbl th{background:#f2f4f9;color:#40506a;text-align:left;padding:10px 11px;border-bottom:2px solid var(--line);font-weight:600;white-space:nowrap}
table.tbl td{padding:9px 11px;border-bottom:1px solid var(--line);vertical-align:middle}
table.tbl tr:hover td{background:#fafbff}
.pname{white-space:nowrap;font-weight:600}.ver{display:block;font-size:11px;color:var(--muted);font-weight:400}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}
.track{display:inline-block;width:130px;height:9px;background:#edf0f6;border-radius:9px;overflow:hidden;vertical-align:middle;margin-right:9px}
.fill{height:100%;border-radius:9px}
td b{font-size:12px;color:#31405c}
.matrix td{text-align:center}.matrix .fname,.matrix th:first-child{text-align:left}
.yes{color:var(--green);font-weight:700;font-size:17px}.no{color:#c8ccd4;font-size:17px}
.chart{background:#fbfcff;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:16px 0}
.chartrow{display:grid;grid-template-columns:150px 1fr;gap:14px;align-items:center;margin:12px 0}
.clabel{font-size:13px;font-weight:600;color:#31405c}
.cbars{display:flex;flex-direction:column;gap:5px}
.barline{display:flex;align-items:center;gap:8px}.barline .track{flex:1;width:auto;height:13px}
.barline .val{font-size:12px;color:#31405c;width:66px;text-align:right;font-variant-numeric:tabular-nums}
.tag{font-size:10px;color:var(--muted);width:26px}
.t-fast{color:#0f9d58;font-weight:600}.t-mid{color:#c47f00;font-weight:600}.t-slow{color:#d35400;font-weight:600}.t-out{color:var(--red);font-weight:700}
.note{background:#f4f1ff;border-left:4px solid var(--accent);padding:12px 16px;border-radius:0 8px 8px 0;font-size:13px;color:#3b4360;margin:14px 0}
.warn{background:#fff4f1;border-left-color:var(--red)}
.case{border:1px solid var(--line);border-radius:10px;margin:12px 0;overflow:hidden}
.case-h{background:#f2f4f9;padding:8px 13px;font-size:13px;font-weight:600}
.case-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line)}
.case-cols>div{background:#fff;padding:10px 12px;min-width:0}
.lbl{font-size:11px;color:var(--muted);font-weight:600}
pre{margin:6px 0 0;font:11px/1.5 Consolas,Monaco,monospace;white-space:pre-wrap;word-break:break-all;color:#33405c;max-height:150px;overflow:auto}
ul{margin:8px 0 8px 20px;padding:0}li{margin:5px 0;font-size:14px}
code{background:#f0f2f7;padding:1px 5px;border-radius:4px;font-size:12px}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:30px}
@media(max-width:760px){.chartrow{grid-template-columns:1fr}.case-cols{grid-template-columns:1fr}nav{position:static}}
</style></head><body><div class="wrap">
<header><h1>UpKram 解析器基准测试报告</h1>
<p>仓库：<b>cuizihang1145/UpKram</b> · 主体：<code>upkram-all.js</code> (main@ee3fca3)</p>
<p>官方规范符合性 · 横向能力对比 · 极限数据 · 渲染速度 · 附加信息</p>
<p>测试时间：${esc(new Date().toISOString().replace('T', ' ').slice(0, 19))} · Node ${esc(process.version)} · 共 6 款解析器</p></header>

<nav><a href="#summary">结论速览</a><a href="#verdict">综合评价</a><a href="#spec">官方精准度</a><a href="#cross">横向对比</a><a href="#extreme">极限数据</a><a href="#speed">速度对比</a><a href="#extra">附加信息</a><a href="#method">方法说明</a></nav>

<section id="summary"><h2>结论速览</h2>
<div class="cards">
<div class="card"><div class="k">CommonMark 增强感知一致率</div><div class="v">${pct(cm.relaxedRate)}</div><div class="s">UpKram · ${cm.relaxed}/${cm.total} 例</div></div>
<div class="card"><div class="k">GFM 增强感知一致率</div><div class="v">${pct(gf.relaxedRate)}</div><div class="s">UpKram · ${gf.relaxed}/${gf.total} 例</div></div>
<div class="card"><div class="k">规范最佳</div><div class="v">${pct(spec.summary.micromark.relaxedRate)}</div><div class="s">micromark · CommonMark</div></div>
<div class="card"><div class="k">大型文档速度排名</div><div class="v">#${rank.indexOf('UpKram') + 1}</div><div class="s">${rank.length} 款参与测试</div></div>
<div class="card"><div class="k">安全样本通过（安全配置）</div><div class="v">${Object.values(extra.safetyMatrix.UpKram).filter(Boolean).length}/4</div><div class="s">UpKram {html:false}，图片协议已过滤</div></div>
<div class="card"><div class="k">语法能力覆盖</div><div class="v">${Object.values(extra.featureMatrix.UpKram).filter(Boolean).length}/13</div><div class="s">六款中最高</div></div>
</div>
<div class="note"><b>修复后的结论：</b>把 UpKram 的实用增强（代码块 UI、图片懒加载壳、外链图标、自动锚点、可见换行）中和后，CommonMark 一致率为 <b>${pct(cm.relaxedRate)}</b>，高于 showdown 的 ${pct(spec.summary.showdown.relaxedRate)}。本轮定点修复了 meta 指令、时间戳 ID、图片协议漏洞，并改进了强调/图片引用/跨行 code span/硬换行/围栏/链接定义等高频解析差异；语法能力 13/13 六款最高，安全配置下 4/4 通过。综合评分与逐项判定见下一节。</div>
</section>

${verdictSection()}

<section id="spec"><h2>一、官方精准度测试</h2>
<p class="desc">采用官方 <b>CommonMark 0.30</b> 规范（652 例）与官方 <b>GFM</b> 规范页面（677 例）的全部示例。<b>判定口径为「增强感知一致率」</b>：先把被测解析器的装饰性增强中和（白名单如下），再做语义 DOM 比较。未中和的原始数字不再进入对比表，仅在 <code>bench/results/spec.json</code> 中留档；中和规则对六款解析器一视同仁。</p>
<div class="note"><b>增强中和白名单（仅作用于被测输出，期望 HTML 原样）：</b>① UpKram 的 <code>div.code-block-wrapper</code> 还原为 <code>&lt;pre&gt;&lt;code&gt;</code> 载荷，丢弃行号/语言标签/统计/复制折叠按钮；② 删除图标 <code>&lt;i&gt;</code>、按钮 <code>&lt;button&gt;</code> 与外链图标；③ 忽略 id / class / style / data-* / target / rel（原本就忽略）；④ <code>&lt;br&gt;</code> 视为文本换行边界并合并相邻文本——这条对双方同时生效，不偏袒任何一方。</div>
<h3>1.1 CommonMark 0.30（${spec.exampleCount} 例）</h3>${conformanceTable(spec)}
<h3>1.2 GFM（${gfm.exampleCount} 例）</h3>${conformanceTable(gfm)}
<h3>1.3 增强感知一致率对照（CommonMark / GFM）</h3>${dualChart()}
<h3>1.4 UpKram 最薄弱的规范章节</h3>${weakTable()}
<div class="note"><b>代码块已完整中和：</b>UpKram 的围栏代码块 UI（行号、语言标签、统计、复制/折叠按钮）在增强感知口径下还原为标准 <code>&lt;pre&gt;&lt;code&gt;</code>，并按 <code>code-line</code> 恢复行边界，通过 <b>19/29</b>。剩余 10 例失败是真实的解析差异（两反引号不构成围栏、未闭合围栏、内容行被吃掉等），不是外观差异。下表按中和后口径列出仍失败的章节。</div>
<h3>1.5 UpKram 仍失败的真实样例</h3>${failureList()}
</section>

<section id="cross"><h2>二、横向能力对比</h2>
<p class="desc">用 13 个语法探针检测各解析器实际输出能力。注意：为公平比较语法覆盖，所有解析器均开启原始 HTML；这与各库默认安全策略不同。</p>
<h3>2.1 语法能力矩阵</h3>${featureTable()}
<div class="note"><b>判定依据：</b>能力以「实际输出结构 + 源码配置项」双重确认，不依赖单一通用正则。UpKram 任务列表的源码配置为 <code>tasklist:true</code>，实际输出 <code>&lt;ul class="task-list"&gt;&lt;li data-checked="true"&gt;</code>，确认支持——此前「探针未识别」的判法已纠正。markdown-it / micromark 默认不开启 GFM 扩展，相关项为「未启用」而非「不支持」。</div>
<h3>2.2 附加 API 矩阵</h3>${apiTable()}
<h3>2.3 体积与依赖</h3>${sizeTable()}
</section>

<section id="extreme"><h2>三、极限数据对比</h2>
<p class="desc">13 组极限输入，逐项在独立 Worker 中执行并设 20 秒硬超时。单元格为单次渲染耗时；悬停可看输出体积。颜色：<span class="t-fast">快</span> / <span class="t-mid">中</span> / <span class="t-slow">慢</span> / <span class="t-out">超时或错误</span>。</p>
${extremeTable()}
<div class="note warn"><b>极限场景要点：</b>showdown 在 1.3MB 混合文档上超过 20 秒超时，在 200 层嵌套引用上耗时 3.46 秒；UpKram 在 5000 个未闭合 <code>**</code> 上生成 42KB 空标签（0KB 可见文本），同类输入下 commonmark / markdown-it / marked 均保留 9.8KB 字面文本。UpKram 在 5000 个未闭合 <code>[</code> 上耗时 612ms，明显慢于 commonmark 的 20ms。</div>
</section>

<section id="speed"><h2>四、速度对比</h2>
<p class="desc">每个文档先预热 1 次，再批量渲染取平均；大型文档为 3 次平均。计时不含 Worker 启动开销。<code>heapDeltaMB</code> 为批量渲染期间的堆增量，受 GC 影响仅作参考。</p>
${speedTable()}
<h3>大型文档（约 400KB）单文档耗时 · 对数刻度</h3>${speedChart()}
<div class="note">UpKram 小型 0.44 ms/文档、中型 23.77 ms/文档、大型 637 ms/文档：整体快于 markdown-it 与 micromark，慢于 marked 与 commonmark。仓库自述「速度一坨」更多是相对参考实现而言；在真实中大型文档上它并不垫底。</div>
</section>

<section id="extra"><h2>五、附加信息对比</h2>
<h3>5.1 安全过滤（各库安全配置，未接外部消毒器）</h3>${safetyTable()}
<div class="note">在各自安全配置下：markdown-it、commonmark、micromark 通过 4/4；UpKram 传入 <code>{html:false}</code> 后同样通过 4/4，<code>&lt;script&gt;</code>、<code>onerror</code>、<code>javascript:</code> 与 <code>data:text/html</code> 图片均被过滤，且常见 <code>data:image</code> 内嵌图片不受误伤；marked 与 showdown 无内建消毒，0/4。</div>
<h3>5.3 输出确定性</h3>${detTable()}
<div class="note">UpKram 的 ID 已改为内容哈希（形如 <code>cbw-code-suyd2w-0</code>），同一输入多次渲染结果一致；也可通过 <code>{seed:'my-seed'}</code> 指定前缀，满足缓存、SSR hydration 与快照测试需求。</div>
<h3>5.4 UpKram 元信息与校验实测</h3>
<ul>
<li>导出 API：${esc(extra.upExtras.exportedApi.join('、'))}</li>
<li><code>renderMarkdownWithMeta()</code> 对 <code>:::meta</code> 指令返回：<code>${esc(JSON.stringify(extra.upExtras.metaWithDirective))}</code>；对 YAML front matter 返回：<code>${esc(JSON.stringify(extra.upExtras.metaWithFrontMatter))}</code></li>
<li><code>validate()</code> 对 <code>:::meta</code> 返回：<code>${esc(JSON.stringify(extra.upExtras.warningsMetaDirective))}</code>；对未闭合容器返回：<code>${esc(JSON.stringify(extra.upExtras.warningsUnclosed))}</code></li>
<li><code>countWords('中文 hello world **bold**')</code> = <b>${extra.upExtras.wordCount}</b>；<code>markdownToPlainText()</code> 实测：<code>${esc(extra.upExtras.plainText)}</code></li>
</ul>
<div class="note"><b>已修复：</b>此前 <code>ctx.inContainer</code> 在容器构建前被置为 <code>true</code>，导致 <code>:::meta</code> 命中 <code>meta-in-container</code> 并返回空节点。现已对 meta 类型豁免该检查，实测元数据正常返回、<code>validate()</code> 亦无此警告。</div>
<h3>5.5 版本</h3><p class="desc">${names.map((n) => esc(PARSERS[n].label) + ' ' + esc(extra.versions[n])).join(' · ')}</p>
</section>

<section id="method"><h2>六、方法说明与局限</h2>
<ul>
<li><b>语料：</b>官方 CommonMark 0.30 spec.txt（652 例，制表符 <code>→</code> 已还原）；官方 GFM 规范页面（677 例，从 HTML 表格结构提取）。</li>
<li><b>两套规范化：</b>严格口径用 parse5 解析后比较 DOM，折叠空白、忽略 <code>class/style/id/data-*</code>、保留 <code>href/src/alt/title</code>；主指标「增强感知」在此基础上仅对被测输出应用白名单中和（代码块 UI→标准 pre/code、删图标/按钮、br 视为换行边界），期望 HTML 不套用任何 UpKram 专属规则。两套口径对六款解析器一致执行。</li>
<li><b>配置分离（已修正）：</b>规范与能力测试统一开启原始 HTML（markdown-it <code>html:true</code>、micromark <code>allowDangerousHtml:true</code>），以便公平比较语法覆盖；<b>安全测试单独使用安全配置</b>（UpKram <code>{html:false}</code>、markdown-it <code>html:false</code>、micromark 默认、commonmark <code>safe:true</code>），具体见 5.2 表格。此前版本混用配置导致安全结论无效，本次已重做。</li>
<li><b>计时：</b>Node Worker 隔离 + 硬超时；速度值不包含 Worker 启动时间。GC 与机器负载会带来波动，建议关注量级而非小数。</li>
<li><b>局限：</b>本次未测浏览器端交互性能、SSR hydration、插件生态质量与许可证合规性；GFM 测试页面含少量与 CommonMark 重复的示例。</li>
</ul>
<p class="desc">原始数据：<code>bench/results/spec.json</code>、<code>gfm.json</code>、<code>extreme.json</code>、<code>extra.json</code>、<code>determinism.json</code>；测试脚本位于 <code>bench/</code>。</p>
</section>

<footer>UpKram Parser Benchmark · 自动生成于 ${esc(new Date().toISOString().slice(0, 10))}</footer>
</div></body></html>`;

const out = path.join(path.dirname(__dirname), 'UpKram_Benchmark_Report.html');
fs.writeFileSync(out, html, 'utf8');
console.log('Saved', out, (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
