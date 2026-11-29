const fs = require('fs');
const f = process.argv[2];
const needle = process.argv[3];
const before = +(process.argv[4] || 200);
const after = +(process.argv[5] || 200);
const s = fs.readFileSync(f, 'utf8');
const i = s.indexOf(needle);
console.log('index', i);
if (i >= 0) console.log(JSON.stringify(s.slice(Math.max(0, i - before), i + after)));
