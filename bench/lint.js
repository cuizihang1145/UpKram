'use strict';
// CLI: node bench/lint.js <file.md> [--rules r1,r2] [--json] [--quiet]
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const K = require(path.join(root, 'upkram-ni.js'));
const KSM = K.KSMarkdown || K;

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Usage: node bench/lint.js <file.md> [--rules r1,r2] [--json] [--quiet]');
  process.exit(2);
}
const rulesArg = argv.find((a) => a.startsWith('--rules='));
const rules = rulesArg ? rulesArg.slice(8).split(',').filter(Boolean) : null;
const asJson = argv.includes('--json');
const quiet = argv.includes('--quiet');

const md = fs.readFileSync(file, 'utf8');
const diags = KSM.lintMarkdown(md, {}, rules ? { rules } : undefined);
if (asJson) {
  console.log(JSON.stringify(diags, null, 2));
} else if (!quiet) {
  for (const d of diags) {
    const loc = d.position ? `${d.position.start.line}:${d.position.start.column}` : '-';
    console.log(`${loc}\t${d.severity}\t${d.rule}\t${d.message}`);
  }
  if (!diags.length) console.log('OK: no lint findings');
}
const errors = diags.filter((d) => d.severity === 'error').length;
process.exitCode = errors ? 1 : 0;
