const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const P = require(path.join(root, 'upkram-all.js'));
const lines = fs.readFileSync(path.join(root, 'README.md'), 'utf8').split('\n');
let inFence = false;
const out = [];
for (const line of lines) {
  if (/^```/.test(line)) { inFence = !inFence; continue; }
  if (!inFence) continue;
  const t = line.trim();
  if (/^::[^:]/.test(t)) {
    try {
      const h = P.renderMarkdown(t);
      const plain = h.replace(/<[^>]*>/g, '').trim().slice(0, 50);
      out.push((h.includes('::') ? 'UNMATCHED  ' : 'OK         ') + t + '  =>  ' + plain);
    } catch (e) {
      out.push('ERROR      ' + t + '  =>  ' + e.message);
    }
  }
}
const seen = new Set(out);
const spans = fs.readFileSync(path.join(root, 'README.md'), 'utf8').match(/`::[^`]*::`/g) || [];
for (const sp of spans) {
  const t = sp.slice(1, -1);
  if (seen.has(t) || t.includes(' ')) continue;
  try {
    const h = P.renderMarkdown(t);
    const plain = h.replace(/<[^>]*>/g, '').trim().slice(0, 50);
    out.push((h.includes('::') ? 'UNMATCHED  ' : 'OK         ') + t + '  =>  ' + plain);
  } catch (e) {
    out.push('ERROR      ' + t + '  =>  ' + e.message);
  }
}
console.log(out.join('\n'));
