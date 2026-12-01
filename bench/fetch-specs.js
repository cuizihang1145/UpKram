#!/usr/bin/env node
/**
 * Fetch the pinned official conformance suites used by bench/spec-test.js and
 * bench/gfm-test.js. The suites are not shipped in the npm package and are
 * gitignored, so CI and fresh clones must obtain them before `npm test`.
 *
 * Every file is pinned by URL and SHA-256. A file that already matches is
 * left untouched; a mismatched download aborts without replacing it.
 *
 *   node bench/fetch-specs.js          # download only what is missing/stale
 *   node bench/fetch-specs.js --force  # re-verify by downloading everything
 */
'use strict';

var fs = require('fs');
var path = require('path');
var https = require('https');
var crypto = require('crypto');

var ROOT = path.join(__dirname, '..');
var SPECS = [
  {
    file: 'commonmark-spec.txt',
    url: 'https://spec.commonmark.org/0.31.2/spec.txt',
    sha256: 'bfef4ddc97276b6ab6c2a28ace48478e35b1c50e60cde9f517ab8ab030aa3b82',
    label: 'CommonMark 0.31.2'
  },
  {
    file: 'gfm-spec.html',
    url: 'https://github.github.com/gfm/',
    sha256: 'b153d814fdfc8624bb6da7449162c1cd707a637f7d1c1b636eb44b9cf63fa220',
    label: 'GFM 0.29-gfm'
  }
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function download(url, redirects) {
  redirects = redirects || 0;
  return new Promise(function (resolve, reject) {
    https.get(url, { headers: { 'User-Agent': 'UpKram-spec-fetch/1.0' } }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 5) return reject(new Error('too many redirects for ' + url));
        return resolve(download(new URL(res.headers.location, url).toString(), redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(url + ' returned HTTP ' + res.statusCode));
      }
      var chunks = [];
      res.on('data', function (chunk) { chunks.push(chunk); });
      res.on('end', function () { resolve(Buffer.concat(chunks)); });
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  var force = process.argv.indexOf('--force') >= 0;
  for (var i = 0; i < SPECS.length; i++) {
    var spec = SPECS[i];
    var target = path.join(ROOT, spec.file);
    if (!force && fs.existsSync(target) && sha256(fs.readFileSync(target)) === spec.sha256) {
      console.log('spec: ' + spec.label + ' already present (' + spec.file + ')');
      continue;
    }
    var buf = await download(spec.url);
    var actual = sha256(buf);
    if (actual !== spec.sha256) {
      throw new Error(spec.label + ' SHA-256 mismatch: expected ' + spec.sha256 + ', got ' + actual);
    }
    var tmp = target + '.tmp';
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, target);
    console.log('spec: ' + spec.label + ' downloaded (' + spec.file + ', ' + buf.length + ' bytes)');
  }
}

main().catch(function (err) {
  process.stderr.write('spec fetch failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
});
