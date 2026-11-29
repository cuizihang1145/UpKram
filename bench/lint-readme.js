'use strict';
// README 结构自检：专抓“源码看起来是表格/代码块，渲染出来却成了纯文本或空壳”的情况。
// 用法：node bench/lint-readme.js [file]
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');
const { renderMarkdown, validate } = require('../upkram-ni.js');

const file = process.argv[2] || path.join(__dirname, '..', 'README.md');
const md = fs.readFileSync(file, 'utf8');
const lines = md.split(/\r?\n/);
const problems = [];
const push = (kind, line, detail) => problems.push({ kind, line, detail });

// ---------- 1. 围栏：配对、空块、围栏内的伪围栏 ----------
let inFence = false, fenceLine = 0, fenceTick = '', body = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^(\s*)(`{3,}|~{3,})(.*)$/);
  if (!m) { if (inFence) body.push(lines[i]); continue; }
  if (!inFence) {
    inFence = true; fenceLine = i + 1; fenceTick = m[2]; body = [];
  } else if (m[2][0] === fenceTick[0] && m[2].length >= fenceTick.length && !m[3].trim()) {
    if (!body.join('').trim()) push('空代码块', fenceLine, '围栏内没有任何内容');
    inFence = false;
  } else {
    body.push(lines[i]);
  }
}
if (inFence) push('未闭合围栏', fenceLine, '一直延伸到文件末尾');

// ---------- 2. 表格：分隔行是否有表头、列数是否一致 ----------
const isRow = (l) => /^\s*\|/.test(l);
const isDelim = (l) => /^\s*\|[\s:|-]*-[\s:|-]*\|\s*$/.test(l) && /^[\s|:-]+$/.test(l);
for (let i = 0; i < lines.length; i++) {
  if (!isDelim(lines[i])) continue;
  const prev = i > 0 ? lines[i - 1] : '';
  if (!isRow(prev) && !/^Table:/.test(prev)) {
    push('孤儿分隔行', i + 1, '上一行不是表头，这段表格会退化成纯文本');
    continue;
  }
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');
  const head = cells(prev);
  const delim = cells(lines[i]);
  if (head.length !== delim.length) push('表格列数不一致', i, `表头 ${head.length} 列，分隔行 ${delim.length} 列`);
  if (head.every((c) => !c.trim())) push('空表头', i, '表头单元格全空，渲染出来是空表格');
  let j = i + 1, rows = 0;
  while (j < lines.length && isRow(lines[j])) { rows++; j++; }
  if (!rows) push('只有表头的表格', i - 1, '没有任何数据行');
}

// 空表格残片：整行只有空白单元格（早期排版脚本把说明句误切成表格时的产物）
lines.forEach((l, i) => {
  if (/^\s*\|[\s|]*\|\s*$/.test(l)) push('空表格残片', i + 1, '删掉这一行和紧随的分隔行，把说明句还原成段落');
});

// ---------- 3. 渲染结果：空 pre / 空表头 / 断裂的行内代码 ----------
const html = renderMarkdown(md);
const doc = parse5.parse(html);
const txt = (n) => { let s = ''; if (n.nodeName === '#text') s += n.value; (n.childNodes || []).forEach((c) => { s += txt(c); }); return s; };
const collect = (node, tag, out) => { (node.childNodes || []).forEach((c) => { if (c.nodeName === tag) out.push(c); collect(c, tag, out); }); };

const pres = []; collect(doc, 'pre', pres);
pres.forEach((p) => { if (!txt(p).trim()) push('空代码块', 0, '渲染结果里出现空的 <pre>'); });

const tables = []; collect(doc, 'table', tables);
tables.forEach((t) => {
  const trs = []; collect(t, 'tr', trs);
  const rows = trs.map((tr) => { const cs = []; collect(tr, 'th', cs); collect(tr, 'td', cs); return cs.map(txt); });
  if (!rows.length) return push('空表格', 0, '<table> 没有任何行');
  if (rows[0].every((v) => !v.trim())) push('空表头', 0, '渲染结果里表头全空');
  const cols = rows[0].length;
  if (rows.some((r) => r.length !== cols)) push('表格列数不一致', 0, '渲染结果里有行缺列');
});

// 行内代码被塞进整句话（长度长且带中文句读），说明行内代码的定界符配错了
const cls = (n) => ((n.attrs || []).find((a) => a.name === 'class') || {}).value || '';
const isCodeBox = (n) => n.nodeName === 'pre' || /hljs|code-line|code-body|code-block|line-number/.test(cls(n));
let inlineBad = 0;
(function walk(n, raw) {
  const boxed = raw || isCodeBox(n);
  if (n.nodeName === 'code' && !raw) {
    const t = txt(n).trim();
    if (t.length > 24 && /[。；]/.test(t)) inlineBad++;
    (n.childNodes || []).forEach((c) => walk(c, true));
    return;
  }
  (n.childNodes || []).forEach((c) => walk(c, boxed));
})(doc, false);
if (inlineBad) push('代码段吞文本', 0, `${inlineBad} 处行内代码里装着整句话`);

// 纯文本里残留 Markdown 标记（代码区内部不算）
let literal = 0;
(function walk(n, raw) {
  const boxed = raw || isCodeBox(n) || n.nodeName === 'code';
  if (n.nodeName === '#text' && !boxed) {
    if (/\*\*[^*\n]{1,60}\*\*/.test(n.value) || /\]\([^)\s]+\)/.test(n.value) || /```/.test(n.value)) literal++;
  }
  (n.childNodes || []).forEach((c) => walk(c, boxed));
})(doc, false);
if (literal) push('标记未解析', 0, `${literal} 处 ** / 链接 / 围栏 被当成纯文本输出`);

// ---------- 4. 锚点 ----------
const ids = new Set(), links = [];
(function walk(n) {
  (n.childNodes || []).forEach((c) => {
    if (c.attrs) {
      const id = c.attrs.find((a) => a.name === 'id');
      const href = c.attrs.find((a) => a.name === 'href');
      if (id) ids.add(id.value);
      if (href && href.value.startsWith('#')) links.push(href.value.slice(1));
    }
    walk(c);
  });
})(doc);
const broken = links.filter((l) => {
  let d = l; try { d = decodeURIComponent(l); } catch (e) { /* 保持原样 */ }
  return !ids.has(l) && !ids.has(d);
});
if (broken.length) push('锚点失效', 0, broken.slice(0, 5).join(', '));

// ---------- 汇总 ----------
const warns = validate(md);
const byKind = {};
problems.forEach((p) => { byKind[p.kind] = (byKind[p.kind] || 0) + 1; });
console.log(`文件：${path.relative(process.cwd(), file)}`);
console.log(`表格 ${tables.length} 个，代码块 ${pres.length} 个，锚点 ${links.length} 条，validate 警告 ${warns.length} 条`);
if (!problems.length) {
  console.log('结构自检通过：没有空表格、空代码块、孤儿表格行或被吞的标记。');
} else {
  problems.forEach((p) => console.log(`  [${p.kind}]${p.line ? ' 第 ' + p.line + ' 行' : ''} ${p.detail}`));
  console.log(`共 ${problems.length} 处问题`);
}
process.exit(problems.length || warns.length ? 1 : 0);
