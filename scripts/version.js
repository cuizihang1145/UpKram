#!/usr/bin/env node
/**
 * Single source of truth for the engine version.
 *
 * `package.json` holds the version; the shipped single-file builds cannot read
 * it (they are copied around on their own), so `VERSION` is stamped into them
 * by this script. Nobody edits the number by hand.
 *
 *   node scripts/version.js           # check: fails when anything drifted
 *   node scripts/version.js --write   # stamp every file from package.json
 *   node scripts/version.js --write --stage   # ... and `git add` the results
 *
 * `npm version <bump>` runs this automatically through the `version` lifecycle
 * hook, and `npm pack` / `npm publish` re-check it through `prepack`.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var ROOT = path.join(__dirname, '..');
var PKG = path.join(ROOT, 'package.json');

/** Files that carry a generated copy of the version. */
var TARGETS = [
  { file: 'upkram-all.js', re: /(\/\*!upkram-version=")([^"]*)("\*\/)/, why: 'full build version marker' },
  { file: 'upkram-ni.js', re: /(\/\*!upkram-version=")([^"]*)("\*\/)/, why: 'no-interaction build version marker' },
  { file: 'upkram-all.js', re: /(VERSION:")([^"]*)(")/, why: 'full build runtime VERSION' },
  { file: 'upkram-ni.js', re: /(VERSION:")([^"]*)(")/, why: 'no-interaction build runtime VERSION' },
  { file: 'docs/manual/api.md', re: /(import \{ VERSION \} from 'upkram';\s*\/\/ ')([^']*)(')/, why: 'API doc example' },
  { file: 'docs/manual/api.md', re: /(window\.KSMarkdown\.VERSION;\s*\/\/ ')([^']*)(')/, why: 'API doc example' },
  { file: 'upkram.d.ts', re: /(Engine version, e\.g\. `")([^"]*)("`)/, why: 'type declaration doc' }
];

/** Files that must not embed a version at all: they read the API instead. */
var NO_LITERAL = ['bin/cli.js', 'upkram.mjs', 'upkram-ni.mjs', 'upkram-all.mjs'];
var SEMVER_RE = /\b\d+\.\d+\.\d+\b/;

function readVersion(file) {
  var pkg = JSON.parse(fs.readFileSync(file || PKG, 'utf8'));
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    throw new Error('package.json has no valid "version" field');
  }
  return pkg.version;
}

/** Compute every change without touching disk. */
function plan(version) {
  var out = [];
  for (var i = 0; i < TARGETS.length; i++) {
    var target = TARGETS[i];
    var abs = path.join(ROOT, target.file);
    var text = fs.readFileSync(abs, 'utf8');
    var m = text.match(target.re);
    if (!m) {
      out.push({ file: target.file, why: target.why, error: 'pattern not found' });
      continue;
    }
    out.push({
      file: target.file,
      why: target.why,
      from: m[2],
      to: version,
      changed: m[2] !== version,
      // Bind the regex now: a plain closure would capture the loop variable.
      apply: (function (re) {
        return function apply(source) {
          return source.replace(re, function (_, a, __, c) {
            return a + version + c;
          });
        };
      })(target.re)
    });
  }
  return out;
}

/** Rewrite every stamped file. Returns the list of files actually written. */
function sync(version) {
  var version = version || readVersion();
  var items = plan(version);
  var broken = items.filter(function (it) { return it.error; });
  if (broken.length) {
    throw new Error('cannot sync version: ' + broken.map(function (b) { return b.file + ' (' + b.error + ')'; }).join(', '));
  }

  var grouped = Object.create(null);
  items.forEach(function (it) {
    if (!it.changed) return;
    var abs = path.join(ROOT, it.file);
    grouped[abs] = (grouped[abs] || fs.readFileSync(abs, 'utf8'));
    grouped[abs] = it.apply(grouped[abs]);
  });

  var written = [];
  Object.keys(grouped).forEach(function (abs) {
    fs.writeFileSync(abs, grouped[abs], 'utf8');
    written.push(path.relative(ROOT, abs).replace(/\\/g, '/'));
  });
  return { version: version, written: written };
}

/** Verify every stamped file matches package.json. */
function check(version) {
  var version = version || readVersion();
  var problems = [];

  plan(version).forEach(function (it) {
    if (it.error) problems.push(it.file + ': ' + it.error);
    else if (it.changed) problems.push(it.file + ': VERSION is "' + it.from + '", package.json says "' + it.to + '"');
  });

  NO_LITERAL.forEach(function (rel) {
    var abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) return;
    var hit = fs.readFileSync(abs, 'utf8').match(SEMVER_RE);
    if (hit) problems.push(rel + ': embeds a literal version ("' + hit[0] + '") instead of reading the API');
  });

  return { version: version, ok: problems.length === 0, problems: problems };
}

/** Stage the stamped files so `npm version`'s commit includes them. */
function stage(files) {
  if (!files.length) return false;
  if (!fs.existsSync(path.join(ROOT, '.git'))) return false;
  try {
    childProcess.execFileSync('git', ['add', '--'].concat(files), { cwd: ROOT, stdio: 'ignore' });
    return true;
  } catch (err) {
    return false;
  }
}

function main(argv) {
  var write = argv.indexOf('--write') >= 0;
  var doStage = argv.indexOf('--stage') >= 0;
  var quiet = argv.indexOf('--quiet') >= 0;

  var version;
  try {
    version = readVersion();
  } catch (err) {
    process.stderr.write('version: ' + err.message + '\n');
    process.exitCode = 1;
    return;
  }

  if (write) {
    var result;
    try {
      result = sync(version);
    } catch (err) {
      process.stderr.write('version: ' + err.message + '\n');
      process.exitCode = 1;
      return;
    }
    if (!quiet) {
      process.stdout.write(result.written.length
        ? 'version: stamped ' + version + ' into ' + result.written.join(', ') + '\n'
        : 'version: already at ' + version + ', nothing to do\n');
    }
    if (doStage) stage(result.written);
    return;
  }

  var report = check(version);
  if (!report.ok) {
    process.stderr.write('version: out of sync with package.json (' + version + ')\n');
    report.problems.forEach(function (p) { process.stderr.write('  - ' + p + '\n'); });
    process.stderr.write('  run: npm run version:sync\n');
    process.exitCode = 1;
    return;
  }
  if (!quiet) process.stdout.write('version: ' + version + ' is consistent\n');
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { readVersion: readVersion, sync: sync, check: check, stage: stage, ROOT: ROOT };
