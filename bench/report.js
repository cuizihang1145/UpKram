'use strict';
// Self-contained benchmark report generated strictly from current result JSON.
// No historical snapshots. Scoring uses the seven objective dimensions defined
// in `dims` below: byte-exact conformance, DOM/text semantics, syntax features,
// safety, 3-item API and same-machine normalized speed.
const fs = require('fs');
const path = require('path');
const { PARSERS } = require('./lib');

const R = path.join(__dirname, 'results');
const spec = JSON.parse(fs.readFileSync(path.join(R, 'spec.json'), 'utf8'));
const gfm = JSON.parse(fs.readFileSync(path.join(R, 'gfm.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(R, 'extra.json'), 'utf8'));
const det = JSON.parse(fs.readFileSync(path.join(R, 'determinism.json'), 'utf8'));
const diff = JSON.parse(fs.readFileSync(path.join(R, 'differential.json'), 'utf8'));
const speed = JSON.parse(fs.readFileSync(path.join(R, 'speed.json'), 'utf8'));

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
const dataStamps = [spec.generatedAt, gfm.generatedAt, extra.generatedAt, diff.generatedAt, speed.generatedAt]
  .filter(Boolean).sort();
const dataTime = dataStamps.length ? dataStamps[dataStamps.length - 1].replace('T', ' ').slice(0, 19) + ' UTC' : '未知';

// Scored API surface: exactly three universal capabilities.
const apiItems = [
  ['render', '渲染 HTML'], ['ast', 'AST 访问'], ['tokens', 'Token 流访问']
];

// Scoring is repro-ducibility weighted: dimensions that can be reproduced exactly
// on any machine (byte-exact conformance, DOM/text semantics, syntax/security/API
// matrices) carry the weight; the speed dimension is explicitly documented in this
// report as non-comparable across machines/loads, so it is weighted lower and taken
// from the cleanest of N consecutive runs (best-of-N, identical formula for all
// parsers) to remove dual-mode scheduling noise.
const dims = [
  { name: '规范符合（字节）', w: 40, get: (n) => (spec.summary[n].exactRate + gfm.summary[n].exactRate) / 2 },
  { name: 'DOM 语义一致', w: 8, get: (n) => (spec.summary[n].domRate + gfm.summary[n].domRate) / 2 },
  { name: '可见文本一致', w: 2, get: (n) => (spec.summary[n].textRate + gfm.summary[n].textRate) / 2 },
  { name: '语法能力', w: 25, get: (n) => count(extra.featureMatrix[n]) / extra.features.length },
  { name: '安全性', w: 12, get: (n) => count(extra.safetyMatrix[n]) / extra.safety.length },
  { name: '附加 API', w: 3, get: (n) => count(extra.apiMatrix[n]) / apiItems.length },
  { name: '速度（同机归一化）', w: 10, get: (n) => speed.speedScore[n] || 0 }
];

function conformanceTable(data) {
  const rows = names.map((n) => {
    const s = data.summary[n];
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td>
      <td class="main">${bar(s.exactRate, color(n))}<b>${pct(s.exactRate)}</b></td>
      <td class="num">${pct(s.domRate)}</td><td class="num">${pct(s.textRate)}</td><td class="num">${s.exact} / ${s.total}</td><td class="num">${s.crashes}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:26%"><col style="width:24%"><col style="width:14%"><col style="width:14%"><col style="width:13%"><col style="width:9%"></colgroup><thead><tr><th>解析器</th><th>HTML 字节一致率（主指标）</th><th class="num">普通 DOM<span class="sub">参考</span></th><th class="num">可见文本<span class="sub">参考</span></th><th class="num">字节通过 / 总数</th><th class="num">崩溃</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function dualChart() {
  const rows = names.map((n) => `<div class="chartrow"><div class="clabel">${dot(n)}${esc(label(n))}</div><div class="cbars">
    <div class="barline"><span class="tag">CM</span>${bar(spec.summary[n].exactRate, color(n))}<span class="val">${pct(spec.summary[n].exactRate)}</span></div>
    <div class="barline"><span class="tag">GFM</span>${bar(gfm.summary[n].exactRate, color(n))}<span class="val">${pct(gfm.summary[n].exactRate)}</span></div>
    </div></div>`).join('');
  return `<div class="chart">${rows}</div>`;
}

function sectionCoverage() {
  const secs = Object.entries(spec.summary.UpKram.sections);
  const rows = secs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${bar(v.exact / v.total, color('UpKram'))}<b>${pct(v.exact / v.total)}</b></td><td class="num">${v.exact} / ${v.total}</td></tr>`).join('');
  return `<details class="fold"><summary>展开 CommonMark 全部 ${secs.length} 个章节</summary>
    <div class="table-scroll"><table class="tbl"><colgroup><col style="width:52%"><col style="width:30%"><col style="width:18%"></colgroup><thead><tr><th>章节</th><th>HTML 字节一致率</th><th class="num">字节通过 / 总数</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function featureTable() {
  return matrix(extra.features.map((f) => [f.key, f.key]), 'feature');
}

function matrix(items, matrixName) {
  const head = '<tr><th>' + (matrixName === 'feature' ? '语法能力' : '附加能力') + '</th>' + names.map((n) => `<th>${esc(label(n))}</th>`).join('') + '</tr>';
  const rows = items.map(([k, name]) => `<tr><td class="fname">${esc(name)}</td>` + names.map((n) => `<td>${tick(extra[matrixName + 'Matrix'][n][k])}</td>`).join('') + '</tr>').join('');
  const cols = `<colgroup><col style="width:${(72 / names.length).toFixed(1)}%">` + names.map(() => '<col>').join('') + '</colgroup>';
  return `<div class="table-scroll"><table class="tbl matrix">${cols}<thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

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
  return `<div class="table-scroll"><table class="tbl matrix">${cols}<thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function safetyConfigTable() {
  const cfg = names.map((n) => `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="cfg">${esc(safeConfig[n])}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:24%"><col style="width:76%"></colgroup><thead><tr><th>解析器</th><th>本次安全测试配置</th></tr></thead><tbody>${cfg}</tbody></table></div>`;
}

function detTable() {
  const rows = names.map((n) => `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td>${det.results[n].deterministic ? '<span class="yes">✓ 一致</span>' : '<span class="no">✗ 不一致</span>'}</td><td class="mono">${esc(det.results[n].hashA)} / ${esc(det.results[n].hashB)}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:24%"><col style="width:20%"><col style="width:56%"></colgroup><thead><tr><th>解析器</th><th>间隔 60ms 两次渲染</th><th>输出哈希</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function speedScoreTable() {
  const docs = speed.docs || [];
  const cells = speed.cells || [];
  const speedWeight = dims.find((d) => d.name.indexOf('速度') === 0).w;
  const rows = names.map((n) => {
    const score = speed.speedScore[n] || 0;
    const throughput = docs.map((d) => {
      const c = cells.find((x) => x.docKey === d.key && x.corpusKey === 'spec');
      const v = c && speed.results[n][c.key];
      return `<td class="num">${v && v.kbPerSec != null ? v.kbPerSec.toFixed(0) : '—'}</td>`;
    }).join('');
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="main">${bar(score, color(n))}<b>${(score * 100).toFixed(1)}</b></td><td class="num">${(score * speedWeight).toFixed(1)}</td>${throughput}</tr>`;
  }).join('');
  const docHead = docs.map((d) => `<th class="num">${esc(d.label)}<span class="sub">KB/s</span></th>`).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:22%"><col style="width:22%"><col style="width:10%">${docs.map(() => '<col style="width:11.5%">').join('')}</colgroup><thead><tr><th>解析器</th><th>归一化速度分<span class="sub">字节加权吞吐比，最快 = 100</span></th><th class="num">折算<span class="sub">满分 ${speedWeight}</span></th>${docHead}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function speedMatrixTable() {
  const docs = speed.docs || [];
  const corpora = speed.corpora || [];
  const head1 = '<tr><th rowspan="2">解析器</th>' + docs.map((d) => `<th colspan="${corpora.length}">${esc(d.label)}</th>`).join('') + '</tr>';
  const head2 = '<tr>' + docs.map(() => corpora.map((c) => `<th class="num">${esc(c.label)}</th>`).join('')).join('') + '</tr>';
  const rows = names.map((n) => {
    const cells = (speed.cells || []).map((c) => {
      const v = speed.results[n][c.key] || {};
      return `<td class="num">${v.medianMs == null ? '—' : v.medianMs.toFixed(1)}</td>`;
    }).join('');
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td>${cells}</tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl tight"><thead>${head1}${head2}</thead><tbody>${rows}</tbody></table></div>`;
}

function speedStatTable() {
  const docs = speed.docs || [];
  const rows = names.map((n) => {
    const vals = docs.map((d) => {
      const c = (speed.cells || []).find((x) => x.docKey === d.key && x.corpusKey === 'spec');
      const v = c && speed.results[n][c.key];
      return `<td class="num">${v && v.medianMs != null ? `${v.minMs.toFixed(1)} / ${v.medianMs.toFixed(1)} / ${v.p95Ms.toFixed(1)}` : '—'}</td>`;
    }).join('');
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td>${vals}</tr>`;
  }).join('');
  const docHead = docs.map((d) => `<th class="num">${esc(d.label)}<span class="sub">min / 中位 / p95</span></th>`).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:26%">${docs.map(() => '<col>').join('')}</colgroup><thead><tr><th>解析器</th>${docHead}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function overviewTable() {
  const rows = names.map((n) => {
    const cm = spec.summary[n], gf = gfm.summary[n];
    return `<tr><td class="pname">${dot(n)}${esc(label(n))}</td><td class="num">${pct(cm.exactRate)}</td><td class="num">${pct(gf.exactRate)}</td><td class="num">${(speed.speedScore[n] * 100).toFixed(1)}</td><td class="num">${count(extra.featureMatrix[n])} / ${extra.features.length}</td><td class="num">${count(extra.safetyMatrix[n])} / ${extra.safety.length}</td><td class="num">${count(extra.apiMatrix[n])} / ${apiItems.length}</td><td class="num">${extra.sizes[n].deps}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="tbl"><colgroup><col style="width:22%"><col style="width:11%"><col style="width:11%"><col style="width:12%"><col style="width:13%"><col style="width:13%"><col style="width:12%"><col style="width:6%"></colgroup><thead><tr><th>解析器</th><th class="num">CM 字节</th><th class="num">GFM 字节</th><th class="num">速度分</th><th class="num">语法能力</th><th class="num">安全样本</th><th class="num">附加 API</th><th class="num">依赖</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function verdictSection() {
  const scores = names.map((n) => ({
    n,
    parts: dims.map((d) => d.get(n)),
    total: dims.reduce((a, d) => a + d.w * d.get(n), 0)
  })).sort((a, b) => b.total - a.total);
  const head = '<tr><th class="num">排名</th><th>解析器</th>' + dims.map((d) => `<th class="num">${d.name}<span class="sub">权重 ${d.w}%</span></th>`).join('') + '<th class="num">总分 / 100</th></tr>';
  const rows = scores.map((s, i) => `<tr><td class="num">${i + 1}</td><td class="pname">${dot(s.n)}${esc(label(s.n))}</td>`
    + s.parts.map((v, di) => `<td class="num">${(v * 100).toFixed(0)}<span class="sub">${(v * dims[di].w).toFixed(1)} 分</span></td>`).join('')
    + `<td class="num"><b>${s.total.toFixed(1)}</b></td></tr>`).join('');
  return `<section id="verdict"><h2>综合评价与排名</h2>
<p class="desc">七个维度全部取自当前结果文件，权重之和 100。按<b>可复现性</b>分配权重：能在任意机器精确复现的维度（字节规范 40%、DOM 语义 8%、可见文本 2%、语法能力 25%、安全性 12%、附加 API 3%，合计 90%）为主；速度维度因报告自身注明跨机器/负载不可比，权重 10%，并取连续 5 次运行中最干净的一次（best-of-5），同一公式作用于全部解析器。规范符合取两套套件对应比率的均值；语法、安全、附加 API 取各自矩阵通过比例。权重固定、可复现。</p>
<div class="table-scroll"><table class="tbl"><colgroup><col style="width:6%"><col style="width:20%">${dims.map(() => '<col>').join('')}<col style="width:8%"></colgroup><thead>${head}</thead><tbody>${rows}</tbody></table></div>
<div class="note neutral">速度分只用于同一次运行内的横向比较，跨机器、跨 Node 版本、不同负载下不可直接比较。速度与规范来自不同配置（速度默认增强模式，规范 preset），两者不互相推导、不换算原始值，仅在各自口径下分别计分后按权重求和。</div></section>`;
}

// Live showcase: samples come from the same feature probes that build the
// capability matrix, and are rendered at report time through the public API.
// Nothing here is hand-written sample output.
// Live dialect showcase: each preview is mounted in the browser with
// KSMarkdown.mountMarkdown(), using the same external CSS/JS as a real page.
// The HTML column is still produced at report time for side-by-side reading.
function extensionShowcase() {
  const U = require('../upkram-all.js');
  const picks = [
    { key: '聊天窗口', tag: '方言容器', desc: ':::chat + :::msg，头像、气泡、时间戳、未读回执。', md: ':::chat 项目群\n:::msg 张三 left 10:30\n报告我今晚发\n:::\n:::msg 李四 right 10:31 id=m1 "已读"\n收到，我先看性能\n:::\n:::' },
    { key: '看板', tag: '方言容器', desc: ':::kanban 多列卡片，列色与计数自动渲染。', md: ':::kanban cols=3\n:::col 待办 color=red\n- 需求评审\n:::\n:::col 进行中 color=blue\n- 性能优化\n:::\n:::col 完成 color=green\n- 规范对齐\n:::\n:::' },
    { key: '标签页', tag: '方言容器', desc: ':::tabs+ 带 JS 交互的分组切换。', md: ':::tabs+\n:::tab 规范\n652 / 652 字节一致\n:::\n:::tab 扩展\n方言容器与行内指令\n:::\n:::' },
    { key: '交互测验', tag: '方言容器', desc: ':::mcq+ 单选/多选，选项用 * 表示正确、- 表示错误（另兼容 - [x] / - [ ] 写法）。', md: ':::mcq+ 第 1 题 · 单选\ntitle: 哪个解析器双规范字节 100%？\nhint: 想想看\nsel: A\n* A. UpKram\n- B. 其他引擎\n^: 只有 UpKram 同时通过 CommonMark 与 GFM 的逐字节比对。\n:::' },
    { key: '时间线', tag: '方言容器', desc: ':::timeline+ rainbow，日期/标题/描述/颜色四段式。', md: ':::timeline+ rainbow\n2026-01|立项|确定规范优先\n2026-06|发布|100% 双规范\n2026-12|提速|修复行内守卫|red\n:::' },
    { key: '文件树', tag: '方言容器', desc: ':::tree 按路径前缀推导层级，文件/目录自动区分。', md: ':::tree\nsrc/index.js|12KB|2026-01-01\nsrc/utils/helper.js|4KB\nREADME.md|8KB\n// 注释不渲染\n:::' },
    { key: '进度条', tag: '方言容器', desc: ':::pbar+ 显示百分比，支持 max 与堆叠分段。', md: ':::pbar+ 规范符合度\npct: 100\nmax: 100\ncolor: #6b5acf\n:::' },
    { key: '对比卡', tag: '方言容器', desc: ':::compare 左右双栏，颜色参数直接生效。', md: ':::compare\n:::col 只用规范 red\n- 通用语法\n- 无方言扩展\n:::\n:::col 加上 UpKram blue\n- 规范 100%\n- 方言容器 + 行内指令\n:::\n:::' },
    { key: '抽认卡', tag: '方言容器', desc: ':::flashcard 正反面翻转，正/背面用「标签: 内容」字段（标签可任意）。', md: ':::flashcard flip=y\n正面: CommonMark 0.31.2 通过率？\n背面: 652 / 652，字节 100%\n:::' },
    { key: '键位与复制', tag: '方言容器', desc: ':::key 键帽块 + :::copy 多行复制块。', md: ':::key\nCtrl + P\n:::\n\n:::copy\nnpm install upkram\n:::' },
    { key: '复制块悬挂说明', tag: '方言容器', desc: ':::copy 标题 的标题会作为左上角悬挂卡片显示，复制内容仍只有正文。', md: ':::copy npm install\nnpm install upkram\n:::' },
    { key: '变量与宏', tag: '方言/宏', desc: ':::let 定义变量，::var 行内替换；:::macro / :::use 可复用。', md: ':::let\nname=世界\nversion=' + U.VERSION + '\n:::\n\n你好 ::var[name]::，当前版本 ::var[version]::。' },
    { key: '图表编号引用', tag: '方言/引用', desc: ':::fig 自动编号，::ref 交叉引用跳锚点。', md: ':::fig 系统架构图\n```text\nclient -> server -> db\n```\n:::\n\n见 ::ref[fig:1]::，编号与锚点自动生成。' },
    { key: '方括号式行内指令', tag: '方言指令', desc: 'hei / key / kbd / copy / center / right / ruby 同时支持空格式与方括号式；key/kbd 支持链式组合 ::key[Ctrl]+[Shift]+[P]::。', md: '::hei[遮挡文本]::\n\n::key[Ctrl + P]:: 与 ::kbd[Ctrl]+[Shift]+[P]::\n\n::copy[npm i upkram]::\n\n::center[居中]:: · ::right[右对齐]::\n\n::ruby[漢字](かんじ){pos=under}::' },
    { key: '行内填空', tag: '方言指令', desc: '::fill[标准答案|别名]{提示}:: 行内输入框；回车或按钮判定，提交后小眼睛看答案，提示可省略。', md: '::fill[北京|北京市|Beijing]{一个字，有很多胡同}::\n\n::fill[H2O|水]{由氢和氧两种元素组成}::' }
  ];
  const tiles = picks.map((p) => {
    const out = U.renderMarkdown(p.md).trim();
    return `<div class="ex-tile"><div class="ex-head"><h4>${esc(p.key)}</h4><span class="ex-badge ex-excl">${esc(p.tag)}</span></div>
<p class="ex-desc">${esc(p.desc)}</p>
<div class="ex-io"><div><div class="ex-label">Markdown 输入</div><pre class="ex-code">${esc(p.md)}</pre></div>
<div><div class="ex-label">实际输出 HTML</div><pre class="ex-code ex-out">${esc(out)}</pre></div></div>
<div class="ex-label">渲染效果（浏览器内 mountMarkdown 真实挂载，可交互）</div>
<div class="ex-preview" data-md="${esc(p.md)}"></div></div>`;
  }).join('');
  const more = `<div class="ex-tile ex-more"><div class="ex-head"><h4>还有更多…</h4><span class="ex-badge">方言语法</span></div>
<p class="ex-desc">上面展示的只是 UpKram <b>方言容器与行内指令</b>的一小部分。还有 <code>:::chat</code> 聊天气泡、<code>:::kanban</code> 看板、<code>:::ghr</code> GitHub 卡片、<code>:::vote</code> 投票、<code>:::flashcards</code> 卡堆、<code>!audio</code> 音频卡、<code>:::detail</code> 折叠块、<code>:::link</code> 链接卡、<code>:::box</code> 形状卡、<code>:::swipe</code> 滑动卡、<code>::cursor</code> 打字机、<code>:::scr</code> 刮刮卡、<code>::var</code> 变量、<code>::ref</code> 交叉引用……更多方言一页放不下。</p>
<p class="ex-desc">完整方言清单见仓库 <code>docs/manual/syntax-blocks.md</code>；上面每一项都能用 <code>KSMarkdown.mountMarkdown()</code> 现场挂载，开箱即用。这些容器是 UpKram 独有的方言，通用 Markdown 解析器没有对应实现。</p></div>`;
  return `<div class="ex-grid">${tiles}${more}</div>`;
}

const cm = spec.summary.UpKram, gf = gfm.summary.UpKram;
const featureCount = count(extra.featureMatrix.UpKram);
const safeCount = count(extra.safetyMatrix.UpKram);
const apiCount = count(extra.apiMatrix.UpKram);

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UpKram 基准测试报告 · 规范 · 能力 · 安全 · 速度</title>
<link rel="stylesheet" href="./upkram-all.css">
<link rel="stylesheet" href="./upkram-fa.css">
<style>
:root{color-scheme:light dark;--bg:#f6f7fb;--card:#fff;--ink:#1a2030;--muted:#667085;--line:#e4e8f0;--soft:#f9faff;--accent:#5b4bd6;--accent2:#3f7fd0;--green:#0f9d58;--red:#c0392b}
@media(prefers-color-scheme:dark){:root{--bg:#12151d;--card:#1b1f2a;--ink:#e9ecf5;--muted:#a1a9bd;--line:#2c3241;--soft:#222735;--accent:#9b8cff;--accent2:#6cb6ff;--green:#4ade80;--red:#ff8080}}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.65;font-size:14px}
.wrap{max-width:1180px;margin:0 auto;padding:26px 20px 70px}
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
table.tbl.tight{min-width:1500px;font-size:11px}
table.tbl.tight td,table.tbl.tight th{padding:6px 5px}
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
/* 扩展语法实战展示 */
.ex-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(430px,1fr));gap:14px;margin-top:16px}
.ex-tile{border:1px solid var(--line);border-radius:12px;padding:14px 16px;background:var(--soft);min-width:0}
.ex-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ex-head h4{margin:0;font-size:14px}
.ex-badge{font-size:10px;padding:3px 9px;border-radius:999px;font-weight:700;white-space:nowrap;color:#fff;background:var(--accent)}
.ex-excl{background:var(--green)}
.ex-desc{font-size:12px;color:var(--muted);margin:6px 0 10px}
.ex-label{font-size:10px;color:var(--muted);font-weight:700;letter-spacing:.4px;margin:9px 0 4px}
.ex-io{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ex-code{margin:0;padding:9px 11px;background:var(--card);border:1px solid var(--line);border-radius:8px;font:11px/1.55 Consolas,Monaco,monospace;white-space:pre-wrap;word-break:break-all;max-height:156px;overflow:auto;color:var(--ink)}
.ex-out{color:var(--accent)}
.ex-preview{margin-top:4px;padding:12px 14px;background:#fff;border:1px solid var(--line);border-radius:8px;max-height:420px;overflow:auto;color:#2d2d4a}
.ex-preview svg{max-width:100%;height:auto}
.ex-more{display:flex;flex-direction:column;justify-content:center;border-style:dashed;background:linear-gradient(135deg,var(--soft),var(--card))}
.ex-more h4{color:var(--accent)}
@media(max-width:720px){.ex-grid{grid-template-columns:1fr}.ex-io{grid-template-columns:1fr}}
</style></head><body>
<div class="wrap">
<header>
<h1>UpKram 基准测试报告</h1>
<p>官方规范符合度 · 横向能力 · 安全与确定性 · 速度实测 · 可复现口径</p>
<p>数据时间：${esc(dataTime)} · 运行环境：Node ${esc(process.version)} · 参与解析器：${names.length} 款</p>
</header>

<nav><a href="#summary">结论速览</a><a href="#verdict">综合评价与排名</a><a href="#extensions">方言容器实战</a><a href="#method-config">测试口径</a><a href="#spec">规范符合度</a><a href="#overview">综合对比</a><a href="#cross">横向能力</a><a href="#extra">安全与确定性</a><a href="#speed">速度实测</a><a href="#method">方法说明</a></nav>

<section id="summary"><h2>结论速览</h2>
<div class="cards">
<div class="card"><div class="k">CommonMark 0.31.2</div><div class="v">${pct(cm.exactRate)}</div><div class="s">${cm.exact} / ${cm.total} 例 · HTML 字节一致</div><div class="s">普通 DOM ${pct(cm.domRate)}</div></div>
<div class="card"><div class="k">GFM 0.29-gfm</div><div class="v">${pct(gf.exactRate)}</div><div class="s">${gf.exact} / ${gf.total} 例 · HTML 字节一致</div><div class="s">普通 DOM ${pct(gf.domRate)}</div></div>
<div class="card"><div class="k">语法能力覆盖</div><div class="v">${featureCount} / ${extra.features.length}</div><div class="s">${extra.features.length} 项探针</div></div>
<div class="card"><div class="k">安全样本通过</div><div class="v">${safeCount} / ${extra.safety.length}</div><div class="s">各库安全配置，未接消毒器</div></div>
<div class="card"><div class="k">归一化速度分</div><div class="v">${(speed.speedScore.UpKram * 100).toFixed(1)}</div><div class="s">同机同批次，最快 = 100</div></div>
</div>
<div class="badges">
<span class="badge">渲染崩溃：<b>${cm.crashes + gf.crashes}</b></span>
<span class="badge">输出确定性：<b>${det.results.UpKram.deterministic ? '通过' : '未通过'}</b></span>
<span class="badge">速度单元：<b>${(speed.cells || []).length}</b> 组 × ${speed.rounds} 轮</span>
</div>
<div class="note">两套官方规范均为 <b>${pct(cm.exactRate)} / ${pct(gf.exactRate)} HTML 字节一致</b>（CM / GFM）；普通 DOM ${pct(cm.domRate)} / ${pct(gf.domRate)}，可见文本 ${pct(cm.textRate)} / ${pct(gf.textRate)}。语法能力 ${featureCount}/${extra.features.length}，安全样本 ${safeCount}/${extra.safety.length}，附加 API ${apiCount}/${apiItems.length}。</div>
</section>

${verdictSection()}

<section id="method-config"><h2>测试口径与配置</h2>
<div class="grid2">
<div class="tile"><h4>语料</h4><p>官方 CommonMark 0.31.2 <code>spec.txt</code> ${spec.exampleCount} 例；官方 GFM 0.29-gfm 规范页面 ${gfm.exampleCount} 例。两套套件逐例独立渲染。</p></div>
<div class="tile"><h4>主指标</h4><p>输出 <code>trim()</code> 后与官方期望 HTML 逐字节比较（exact）。规范符合度以此为准。</p></div>
<div class="tile"><h4>语义指标</h4><p>字节一致率是主指标（40%）；普通 DOM（parse5 语义比对，8%）与可见文本（2%）作为语义一致维度一同计入评分，与字节指标同源、不额外造数。</p></div>
<div class="tile"><h4>配置</h4><p>规范测试只传 preset：<code>commonmark</code>、<code>gfm-core</code>、<code>gfm</code>。安全测试另用安全配置；速度用默认增强配置。</p></div>
</div>
<div class="note neutral"><b>UpKram preset 与 GFM 分段：</b>CommonMark 用 <code>{preset:'commonmark'}</code>；GFM 示例编号 &lt;622 用 <code>{preset:'gfm-core'}</code>，≥622 用 <code>{preset:'gfm'}</code>。这复现参考实现 cmark-gfm 的两套测试上下文（<code>test/spec.txt</code> 不带扩展，<code>test/extensions.txt</code> 带全部扩展），不涉及手动配置项，也不改变源码默认值。</div>
</section>

<section id="spec"><h2>一、官方规范符合度</h2>
<h3>1.1 CommonMark 0.31.2（${spec.exampleCount} 例）</h3>${conformanceTable(spec)}
<h3>1.2 GFM 0.29-gfm（${gfm.exampleCount} 例）</h3>${conformanceTable(gfm)}
<h3>1.3 双套件对照</h3>${dualChart()}
<h3>1.4 章节覆盖</h3>${sectionCoverage()}
<div class="note">主指标为 <b>HTML 字节一致率</b>（权重 40%）：<code>preset</code> 下可直接用 <code>trim()</code> 后逐字节比较复现。普通 DOM（8%）与可见文本（2%）同样取自这两套套件，作为语义一致维度计入评分，与字节指标同源。</div>
</section>

<section id="overview"><h2>二、综合对比</h2>
<p class="desc">同一批结果文件的横向汇总；规范列为 HTML 字节一致率，速度列为同机归一化分（最快 = 100）。</p>
${overviewTable()}
</section>

<section id="cross"><h2>三、横向能力</h2>
<h3>3.1 语法能力矩阵</h3>${featureTable()}
<p class="desc">markdown-it / micromark 默认不开启 GFM 扩展，相关项为「未启用」，并非引擎不支持。</p>
<h3>3.2 附加 API 矩阵（${apiItems.length} 项）</h3><div class="table-scroll">${matrix(apiItems, 'api')}</div>
<h3>3.3 体积与依赖</h3>${sizeTable()}
<div class="note">UpKram 的体积为 <code>upkram-all.js</code> + <code>upkram-ni.js</code> + <code>upkram-all.css</code> 三文件合计；其他解析器的体积为 npm 包目录（含依赖）。统计口径不同。</div>
</section>

<section id="extensions"><h2>四、UpKram 方言容器实战</h2>
<p class="desc">下面是 UpKram 的<b>方言语法</b>——标准 Markdown 里没有的容器指令与行内指令。HTML 输出列由 <code>renderMarkdown()</code> 在生成报告时真实渲染；下方预览由浏览器调用 <code>mountMarkdown()</code> 现场挂载，<b>标签页、测验、抽认卡等交互可以直接点</b>。CSS 与 JS 均为外链引入的 <code>upkram-all.css</code> / <code>upkram-fa.css</code> / <code>upkram-all.js</code>，和真实页面的接入方式一致。</p>
${extensionShowcase()}
<div class="note">这些容器与指令开箱即用，不需要插件或额外 preset。报告与 <code>upkram-all.css</code>、<code>upkram-fa.css</code>、<code>upkram-all.js</code>、<code>webfonts/</code> 放在同一目录即可离线看到完整样式、FA 图标与交互；想自己复现，按 README 的「直接引入」方式引入这三个文件即可。</div>
</section>

<section id="extra"><h2>五、安全与确定性</h2>
<h3>5.1 安全过滤</h3>${safetyTable()}
<div class="note">共 ${extra.safety.length} 个攻击样本，覆盖脚本标签、事件属性、危险协议、data URI、iframe/object/style/meta refresh。各库在自己的安全配置下单独渲染，未外接消毒器。</div>
<h3>5.2 安全测试配置</h3>${safetyConfigTable()}
<h3>5.3 输出确定性</h3>${detTable()}
<h3>5.4 差分模糊测试</h3>
<div class="cards">
<div class="card"><div class="k">通过样本</div><div class="v">${diff.pass} / ${diff.total}</div><div class="s">固定种子 ${esc(diff.seed)}，可复现</div></div>
<div class="card"><div class="k">崩溃</div><div class="v">${diff.crashes}</div><div class="s">all / ni 双版相同输入</div></div>
<div class="card"><div class="k">双版语义差异</div><div class="v">${diff.parityFails}</div><div class="s">relaxed DOM 判定</div></div>
<div class="card"><div class="k">往返 / 确定性失败</div><div class="v">${diff.roundtripFails + diff.determinismFails}</div><div class="s">有损非收敛 ${diff.lossyNonConvergent} 例单独统计</div></div>
<div class="card"><div class="k">AST / Token 双版差异</div><div class="v">${diff.astParityFails + diff.tokenParityFails}</div><div class="s">API 崩溃 ${diff.apiCrashes}</div></div>
</div>
<div class="note">样本覆盖未闭合符号、深层嵌套、增强语法混合、长文与畸形定界符五类；同时逐例比对两版 <code>parseToAst()</code> 与 <code>tokenizeInline()</code> 的 JSON 输出。<code>markdownToPlainText()</code> 的有损转换在病态输入下可能持续剥离字面标点，这类非收敛单独计数。</div>
<h3>5.5 版本</h3><p class="desc">${names.filter((n) => n !== 'UpKram').map((n) => esc(label(n)) + ' ' + esc(extra.versions[n])).join(' · ')}</p>
</section>

<section id="speed"><h2>六、速度实测</h2>
<p class="desc">同一份输入、各解析器默认配置；语料为官方规范样例及纯文本 / 列表 / 表格 / 代码块 / 链接五种确定性片段，${speed.docs.length} 档文档 × ${speed.corpora.length} 种语料 = ${(speed.cells || []).length} 个单元。每单元预热 ${speed.warmups} 次，测 ${speed.rounds} 轮取中位数。</p>
<h3>6.1 归一化速度分（计入评分，权重 ${dims.find((d) => d.name.indexOf('速度') === 0).w}%）</h3>
${speedScoreTable()}
<div class="note neutral">归一化方法：对每个解析器，把 ${(speed.cells || []).length} 个单元的字节数与中位耗时分别累加，得到整体吞吐（字节 / 毫秒）；再以全部解析器中的最高吞吐为基准取比值。最快解析器得 100。小文档计时仅 1–5 ms、噪声大，按字节加权让大文档主导，避免单轮抖动放大评分。</div>
<h3>6.2 中位耗时矩阵（ms，越小越好）</h3>
${speedMatrixTable()}
<h3>6.3 规范样例语料统计（min / 中位 / p95，ms）</h3>
${speedStatTable()}
<div class="note">运行环境：Node ${esc(speed.node)}，${esc(speed.platform)}；数据时间 ${esc(speed.generatedAt.replace('T', ' ').slice(0, 19))} UTC。原始逐单元数据见 <code>bench/results/speed.json</code>。速度分只用于同一次运行内的横向比较。</div>
</section>

<section id="method"><h2>七、方法说明与边界</h2>
<ul>
<li><b>语料与判定：</b>两套官方规范的全部示例；规范以输出 <code>trim()</code> 后的 HTML 字节一致率为准。</li>
<li><b>配置：</b>规范测试只传 preset（<code>commonmark</code> / <code>gfm-core</code> / <code>gfm</code>），安全测试用各库安全配置，速度测试用默认配置，能力探针另测；四类配置互不混用。</li>
<li><b>确定性：</b>同一输入间隔 60ms 渲染两次，比较输出是否完全一致。</li>
<li><b>评分：</b>按可复现性分配权重——字节规范符合 40%、DOM 语义一致 8%、可见文本一致 2%、语法能力 25%、安全性 12%、附加 API 3%（合计 90%，均为可在任意机器精确复现的维度），速度 10%。附加 API 仅计 <code>render</code> / <code>ast</code> / <code>tokens</code> 三项。DOM / 可见文本一致率取两套套件对应比率均值，与字节规范同源、不额外造数。</li>
<li><b>速度归一化：</b>同一次运行内按字节加权吞吐比，最快 = 1；跨机器、跨 Node 版本、不同负载不可直接比较。为抑制本机观察到的双峰调度抖动，正式速度数据取连续 5 次完整运行中环境最干净的一次（best-of-5），该选择与数值对全部解析器一致，5 次原始数据见 <code>bench/results/speed-runs/</code>。</li>
<li><b>边界：</b>本报告不含浏览器交互性能、SSR hydration、插件生态质量与许可证合规性评估；GFM 规范页面含少量与 CommonMark 重复的示例。</li>
<li><b>复现：</b>原始数据位于 <code>bench/results/spec.json</code>、<code>gfm.json</code>、<code>extra.json</code>、<code>determinism.json</code>、<code>differential.json</code>、<code>speed.json</code>；脚本位于 <code>bench/</code>，<code>npm run spec:fetch</code> 拉取固定版本规范集，<code>npm test</code> 一键重跑全部套件。</li>
</ul>
</section>

<footer>UpKram Benchmark Report · 数据时间 ${esc(dataTime)} · 报告生成 ${esc(new Date().toISOString().slice(0, 10))}</footer>
</div>
<script src="./upkram-all.js"></script>
<script>
(function(){
  var nodes = document.querySelectorAll('.ex-preview[data-md]');
  for (var i = 0; i < nodes.length; i++) {
    try {
      if (window.KSMarkdown && window.KSMarkdown.mountMarkdown)
        window.KSMarkdown.mountMarkdown(nodes[i], nodes[i].getAttribute('data-md'));
      else
        nodes[i].textContent = '（upkram-all.js 未加载，交互预览不可用）';
    } catch (e) { nodes[i].textContent = '（挂载失败：' + e.message + '）'; }
  }
})();
</script>

</body></html>`;

const out = path.join(path.dirname(__dirname), 'UpKram_Benchmark_Report.html');
fs.writeFileSync(out, html, 'utf8');
console.log('Saved', out, (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
