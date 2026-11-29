const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
for (const file of ['upkram-all.js', 'upkram-ni.js']) {
  let s = fs.readFileSync(path.join(root, file), 'utf8');
  const idx = Math.max(s.lastIndexOf('})(typeof window'), s.lastIndexOf('})();'));
  if (idx < 0) throw new Error('IIFE end not found in ' + file);
  s = s.slice(0, idx) + 'global.__testPick=__cmI18nPick;' + s.slice(idx);
  const tmp = path.join(root, file.replace('.js', '.pluraltest.js'));
  fs.writeFileSync(tmp, s);
  require(tmp);
  const pick = global.__testPick;
  const ru = pick({ 'vote.total': { one: '{n} голос', few: '{n} голоса', many: '{n} голосов', other: '{n} голосов' } }, 'vote.total', { n: 1 }, 'ru');
  console.log(file, 'ru 1 =', ru);
  console.log(file, 'ru 2 =', pick({ 'vote.total': { one: '{n} голос', few: '{n} голоса', many: '{n} голосов', other: '{n} голосов' } }, 'vote.total', { n: 2 }, 'ru'));
  console.log(file, 'ru 5 =', pick({ 'vote.total': { one: '{n} голос', few: '{n} голоса', many: '{n} голосов', other: '{n} голосов' } }, 'vote.total', { n: 5 }, 'ru'));
  console.log(file, 'en 1 =', pick({ 'vote.total': '{n} votes' }, 'vote.total', { n: 1 }, 'en'));
  fs.unlinkSync(tmp);
}
