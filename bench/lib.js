'use strict';
// Shared harness: parser adapters, HTML canonicalization, spec loader, metrics.
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');

const ROOT = path.resolve(__dirname, '..');
const RESULTS = path.join(__dirname, 'results');
fs.mkdirSync(RESULTS, { recursive: true });

const UpKram = require(path.join(ROOT, 'upkram-all.js'));
const MarkdownIt = require('markdown-it');
const showdown = require('showdown');
const commonmark = require('commonmark');
const micromark = require('micromark');
const { marked } = require('marked');

function ver(name) {
  try { return require(`${name}/package.json`).version; } catch (e) { return 'unknown'; }
}

const mdIt = new MarkdownIt({ html: true, linkify: false, typographer: false });
const cmParser = new commonmark.Parser();
const cmRenderer = new commonmark.HtmlRenderer();
const sdConverter = new showdown.Converter();
sdConverter.setFlavor('github');

// Conformance runs may select standard-semantics options per suite via the
// test adapter only. Source-code defaults are never changed.
let UPKRAM_SPEC_CONFIG = undefined;
function setUpKramSpecConfig(cfg) { UPKRAM_SPEC_CONFIG = cfg; }

const PARSERS = {
  UpKram: {
    label: 'UpKram', version: 'main@ee3fca3', color: '#6b5acf',
    render: (s) => UpKram.renderMarkdown(s, typeof UPKRAM_SPEC_CONFIG === 'function' ? UPKRAM_SPEC_CONFIG(s) : UPKRAM_SPEC_CONFIG),
    extra: (s) => UpKram.renderMarkdownWithMeta(s)
  },
  'markdown-it': {
    label: 'markdown-it', version: ver('markdown-it'), color: '#4a90d9',
    render: (s) => mdIt.render(s)
  },
  marked: {
    label: 'marked', version: ver('marked'), color: '#10b981',
    render: (s) => marked.parse(s)
  },
  commonmark: {
    label: 'commonmark (JS reference)', version: ver('commonmark'), color: '#f59e0b',
    render: (s) => cmRenderer.render(cmParser.parse(s))
  },
  micromark: {
    label: 'micromark', version: ver('micromark'), color: '#06b6d4',
    render: (s) => micromark.micromark(s, { allowDangerousHtml: true })
  },
  showdown: {
    label: 'showdown', version: ver('showdown'), color: '#e74c6f',
    render: (s) => sdConverter.makeHtml(s)
  }
};
const PARSER_NAMES = Object.keys(PARSERS);

// Separate renderers for the safety probes. Conformance runs need raw HTML
// enabled to be fair to the spec; security probing must NOT use that config.
const mdItSafe = new MarkdownIt({ html: false, linkify: false, typographer: false });
const cmSafeRenderer = new commonmark.HtmlRenderer({ safe: true });
const SAFE_RENDER = {
  UpKram: (s) => UpKram.renderMarkdown(s, { html: false }),
  'markdown-it': (s) => mdItSafe.render(s),
  marked: PARSERS.marked.render,
  commonmark: (s) => cmSafeRenderer.render(cmParser.parse(s)),
  micromark: (s) => micromark.micromark(s),
  showdown: PARSERS.showdown.render
};
const SAFE_CONFIG = {
  UpKram: '{html:false}（原始 HTML 转义 + 图片协议过滤）',
  'markdown-it': 'html:false（关闭原始 HTML）',
  marked: '默认配置；marked 已移除内建 sanitize，需外部消毒器',
  commonmark: 'HtmlRenderer({safe:true})，过滤危险标签与协议',
  micromark: '默认 allowDangerousHtml:false，原始 HTML 转义为文本',
  showdown: '默认配置；无内建 HTML 消毒'
};

// Semantic attributes retained during canonicalization. Presentation-only
// attributes (class, style, data-*, id) are dropped so that auto-generated
// ids / styling hooks do not distort conformance results.
const SEMANTIC_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'start', 'type', 'colspan', 'rowspan', 'summary', 'align'
]);
// Smart punctuation / dash / ellipsis are presentation enhancements: UpKram
// deliberately converts straight quotes to curly, -- to en dash, --- to em
// dash and ... to ellipsis. Normalize both sides so this never counts as a
// conformance failure. NBSP is whitespace-equivalent.
function smartNormalize(t) {
  return String(t)
    .replace(/\u201c|\u201d|\u201e|\u201f/g, '"')
    .replace(/\u2018|\u2019|\u201a|\u201b/g, "'")
    .replace(/\u2014/g, '---')
    .replace(/\u2013/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u00a0/g, ' ');
}

function canonical(html) {
  const frag = parse5.parseFragment(String(html == null ? '' : html));
  const parts = [];
  function walk(n) {
    if (n.nodeName === '#text') {
      const t = String(n.value || '').replace(/\s+/g, ' ').trim();
      if (t) parts.push('T:' + t);
      return;
    }
    if (n.nodeName === '#comment') return;
    const attrs = (n.attrs || [])
      .filter((a) => SEMANTIC_ATTRS.has(a.name))
      .map((a) => a.name + '=' + String(a.value).replace(/\s+/g, ' ').trim())
      .sort()
      .join(' ');
    parts.push('<' + n.tagName + (attrs ? ' ' + attrs : '') + '>');
    (n.childNodes || []).forEach(walk);
    parts.push('</' + n.tagName + '>');
  }
  frag.childNodes.forEach(walk);
  return parts.join('|');
}

function plainText(html) {
  const frag = parse5.parseFragment(String(html == null ? '' : html));
  const out = [];
  function walk(n) {
    if (n.nodeName === '#text') {
      const t = String(n.value || '').replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
      return;
    }
    if (n.nodeName === '#comment') return;
    (n.childNodes || []).forEach(walk);
  }
  frag.childNodes.forEach(walk);
  return out.join(' ').replace(/\s+/g, ' ').trim();
}

// Token-level edit similarity, used as a graded score in addition to pass/fail.
function tokenize(c) { return c.split('|'); }
function similarity(a, b) {
  const A = tokenize(a), B = tokenize(b);
  const n = A.length, m = B.length;
  if (!n && !m) return 1;
  const max = Math.max(n, m);
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    cur[0] = i;
    for (let j = 1; j <= m; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return Math.max(0, 1 - prev[m] / max);
}

function evaluate(md, expectedHtml, actualHtml) {
  const cExp = canonical(expectedHtml), cAct = canonical(actualHtml);
  const tExp = plainText(expectedHtml), tAct = plainText(actualHtml);
  return {
    exact: String(actualHtml).trim() === String(expectedHtml).trim(),
    dom: cAct === cExp,
    text: tAct === tExp,
    sim: similarity(cExp, cAct)
  };
}

// Enhancement-aware canonicalization.
// UpKram deliberately replaces some standard structures with richer widgets.
// Those are FEATURES, not conformance failures. This canonicalizer neutralizes
// only the known decorative layers so that the remaining differences are real
// parsing differences. Whitelist is explicit and documented in the report.
const DECOR_CLASS = /code-block-header|code-stats|header-actions|lang-label|md-ext-link-icon|line-number|img-loading|img-alt-text|table-wrapper|md-blank-line|md-ext-link/;
function clsOf(n) {
  const a = (n.attrs || []).find((x) => x.name === 'class');
  return a ? String(a.value) : '';
}
function findDesc(n, pred) {
  let found = null;
  (function w(x) {
    if (found) return;
    if (pred(x)) { found = x; return; }
    (x.childNodes || []).forEach(w);
  })(n);
  return found;
}
function collectCode(n, out) {
  if (n.nodeName === '#text') { out.push(String(n.value || '')); return; }
  if (n.tagName === 'i' || n.tagName === 'button' || DECOR_CLASS.test(clsOf(n))) return;
  const isLine = n.tagName === 'span' && /code-line/.test(clsOf(n));
  (n.childNodes || []).forEach((c) => collectCode(c, out));
  if (isLine) out.push('\n'); // preserve line boundaries between code-line spans
}
// Raw inline HTML emitted verbatim (html:true) can leave formatting elements
// unclosed; HTML's adoption-agency rule then lets <b>/<i> wrap later block
// elements, so two semantically identical outputs can canonicalise differently
// depending on which block follows. Close dangling inline tags before parsing.
const INLINE_TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
const INLINE_TAGS = new Set(['b', 'i', 'em', 'strong', 'u', 's', 'del', 'ins', 'mark', 'span', 'a', 'code', 'sub', 'sup', 'small', 'big', 'kbd', 'var', 'cite', 'q']);
function closeDanglingInline(html) {
  const stack = [];
  let m;
  INLINE_TAG_RE.lastIndex = 0;
  while ((m = INLINE_TAG_RE.exec(html))) {
    const tag = m[2].toLowerCase();
    if (!INLINE_TAGS.has(tag)) continue;
    if (m[1] !== '/') stack.push(tag);
    else {
      const idx = stack.lastIndexOf(tag);
      if (idx >= 0) stack.length = idx;
    }
  }
  // Balanced markup: leave untouched so tag-level differences still count.
  if (stack.length === 0) return html;
  // Dangling formatting element: HTML would carry it across block boundaries
  // (adoption agency), which is presentation-only. Strip the inline tags for
  // this comparison so block structure is what gets judged.
  return html.replace(/<\/?(?:b|i|em|strong|u|s|del|ins|mark|small|big)\b[^>]*>/g, '');
}

function canonicalRelaxed(html) {
  const frag = parse5.parseFragment(closeDanglingInline(String(html == null ? '' : html).replace(/\s+$/, '').replace(/>\s+</g, '><')));
  const parts = [];
  function walk(n) {
    if (n.nodeName === '#text') {
      const t = smartNormalize(n.value || '').replace(/\s+/g, ' ');
      if (t.trim()) parts.push('T:' + t.trim());
      return;
    }
    if (n.nodeName === '#comment') return;
    const cls = clsOf(n);
    // Table wrapper is a presentation shell; expose the inner <table> only.
    // Must run before the generic DECOR_CLASS filter, which also matches it.
    if (n.tagName === 'div' && /table-wrapper/.test(cls)) {
      (n.childNodes || []).forEach(walk);
      return;
    }
    // UpKram's interactive task-list widget -> standard checkbox payload.
    // data-checked is a UI state hook, not a semantic attribute.
    if (n.tagName === 'li' && (n.attrs || []).some((a) => a.name === 'data-checked')) {
      parts.push('<li>', '<input type=checkbox>', '</input>');
      (n.childNodes || []).forEach(walk);
      parts.push('</li>');
      return;
    }
    if (n.tagName === 'span' && /md-task-text/.test(cls)) {
      (n.childNodes || []).forEach(walk);
      return;
    }
    if (n.tagName === 'p' && !(n.childNodes||[]).some((c)=>c.nodeName==='#text'?String(c.value||'').trim():true)) return;
    if (n.tagName === 'i' || n.tagName === 'button' || DECOR_CLASS.test(cls)) return;
    // Lazy-image widget -> raw <img> payload (loading spinner and duplicate
    // alt caption are decorative and already filtered by DECOR_CLASS).
    if (n.tagName === 'span' && /img-placeholder/.test(cls)) {
      (n.childNodes || []).forEach(walk);
      return;
    }
    // Rich code-block widget -> standard <pre><code> payload.
    if (n.tagName === 'div' && /code-block-wrapper/.test(cls)) {
      const body = findDesc(n, (x) => x.tagName === 'div' && /code-block-body/.test(clsOf(x)));
      const buf = [];
      if (body) collectCode(body, buf);
      const code = smartNormalize(buf.join('')).replace(/\s+/g, ' ').trim();
      parts.push('<pre>', '<code>');
      if (code) parts.push('T:' + code);
      parts.push('</code>', '</pre>');
      return;
    }
    // A hard line break is semantic (<br />) and must be preserved. Dropping
    // it on both sides used to let a broken breaks:false (which flattened hard
    // breaks into spaces) be judged as a pass against expected <br />. Keep a
    // canonical <br> marker instead; soft newlines are already normalized to
    // spaces in text nodes above, so only genuine hard breaks reach here.
    if (n.tagName === 'br') { parts.push('<br>'); return; }
    const attrs = (n.attrs || [])
      .map((a) => {
        if (a.name === 'style') {
          const m = String(a.value).match(/text-align:\s*(center|right)/i);
          return m ? 'align=' + m[1].toLowerCase() : null;
        }
        return SEMANTIC_ATTRS.has(a.name)
          ? a.name + '=' + smartNormalize(a.value).replace(/\s+/g, ' ').trim()
          : null;
      })
      .filter(Boolean)
      .sort()
      .join(' ');
    parts.push('<' + n.tagName + (attrs ? ' ' + attrs : '') + '>');
    (n.childNodes || []).forEach(walk);
    parts.push('</' + n.tagName + '>');
  }
  frag.childNodes.forEach(walk);
  // Merge adjacent text tokens (needed when <br> or icon removal splits text).
  const merged = [];
  for (const p of parts) {
    if (p.startsWith('T:') && merged.length && merged[merged.length - 1].startsWith('T:')) {
      const joined = (merged[merged.length - 1].slice(2) + ' ' + p.slice(2)).replace(/\s+/g, ' ').trim();
      merged[merged.length - 1] = 'T:' + joined;
    } else merged.push(p);
  }
  return merged.join('|');
}

function evaluateRelaxed(expectedHtml, actualHtml) {
  const cExp = canonicalRelaxed(expectedHtml), cAct = canonicalRelaxed(actualHtml);
  return { relaxedDom: cAct === cExp, relaxedSim: similarity(cExp, cAct) };
}

function loadSpec(file) {
  const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
  const examples = [];
  let section = '(intro)';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = line.match(/^#{2,6}\s+(.*)$/);
    if (h) { section = h[1].trim(); continue; }
    if (!/^`{32}\s*example\s*$/.test(line)) continue;
    const md = [], html = [];
    i++;
    while (i < lines.length && lines[i] !== '.') {
      md.push(lines[i].replace(/→/g, '\t')); i++;
    }
    i++;
    while (i < lines.length && !/^`{32}\s*$/.test(lines[i])) {
      html.push(lines[i].replace(/→/g, '\t')); i++;
    }
    examples.push({
      n: examples.length + 1, section,
      md: md.join('\n'), html: html.join('\n')
    });
  }
  return examples;
}

function save(name, data) {
  const p = path.join(RESULTS, name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
  return p;
}

module.exports = {
  ROOT, RESULTS, PARSERS, PARSER_NAMES, SAFE_RENDER, SAFE_CONFIG,
  canonical, canonicalRelaxed, plainText,
  evaluate, evaluateRelaxed, loadSpec, save, ver, setUpKramSpecConfig
};
