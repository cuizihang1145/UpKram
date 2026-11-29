const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const s = fs.readFileSync(path.join(root, 'upkram-all.js'), 'utf8');

const m = s.match(/RE_OPEN=\/\^::: \(\w+\|?/); // placeholder
const cm = s.match(/var RE_OPEN=\/\^:::\(([^)]+)\)/);
const types = cm ? cm[1].split('|') : [];
console.log('CONTAINER_TYPES', types.length, types.join(','));

const inline = [...s.matchAll(/re:\/::([a-zA-Z]+)/g)].map((x) => x[1]);
console.log('INLINE_DIRECTIVES', new Set(inline).size, [...new Set(inline)].join(','));

const ri = s.indexOf('var RENDERERS=');
const rj = s.indexOf('function renderNode', ri);
const seg = s.slice(ri, rj > 0 ? rj : ri + 40000);
const keys = [...seg.matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(?:function|\(|node|\{)/g)].map((x) => x[1]);
console.log('RENDERERS', new Set(keys).size, [...new Set(keys)].join(','));

for (const k of ['DEFAULT_CONFIG=', 'RE_CALLOUT', 'RE_TREE', 'RE_CHART', 'RE_KANBAN']) {
  const i = s.indexOf(k);
  if (i >= 0) console.log('SNIP', k, s.slice(i, i + 500).replace(/,/g, ',\n'));
}
