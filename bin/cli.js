#!/usr/bin/env node
/**
 * UpKram CLI — render Markdown to HTML.
 *
 *   upkram input.md > out.html
 *   cat input.md | upkram > out.html
 *   upkram input.md --preset gfm -o out.html
 *   upkram lint input.md [--rules r1,r2] [--json] [--quiet]
 *   upkram input.md --check          # render + lint; exit 1 on error findings
 *
 * Zero dependencies. Requires Node.js >= 14.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var upkram = require('../upkram-ni.js');

var VERSION = upkram && upkram.VERSION ? upkram.VERSION : 'unknown';

var HELP = [
  'UpKram ' + VERSION + ' — Markdown / GFM renderer',
  '',
  'Usage',
  '  upkram [options] [file]          Render Markdown to HTML (stdin when no file)',
  '  upkram lint [options] <file>     Lint a Markdown file',
  '',
  'Options',
  '  -o, --output <file>     Write to <file> instead of stdout',
  '  -p, --preset <name>     commonmark | gfm-core | gfm  (standard-only output)',
  '      --gfm               Shorthand for --preset gfm',
  '      --commonmark        Shorthand for --preset commonmark',
  '  -s, --standalone        Wrap the fragment in a complete HTML document',
  '      --title <text>      <title> for --standalone (default: input file name)',
  '      --css <href>        Stylesheet link for --standalone',
  '      --check             Also lint; exit 1 when any error-level finding appears',
  '  -h, --help              Show this help',
  '  -v, --version           Print the version',
  '',
  'Lint subcommand options',
  '      --rules <list>      Comma-separated rule ids to run (default: all)',
  '      --json              Print diagnostics as JSON',
  '      --quiet             Suppress output; exit code still reflects findings',
  '',
  'Examples',
  '  upkram README.md > README.html',
  '  upkram post.md --preset gfm -s --title "Post" --css upkram-all.css -o post.html',
  '  echo "# hi" | upkram --preset commonmark',
  '  upkram lint README.md --rules ref-invalid-list,qr-sensitive-url',
  '  upkram README.md --check > /dev/null   # pre-commit gate',
  ''
].join('\n');

var LINT_HELP = [
  'UpKram ' + VERSION + ' — Markdown linter',
  '',
  'Usage',
  '  upkram lint [options] <file>',
  '',
  '  Reads Markdown from <file> (or stdin with "-") and prints lint findings.',
  '  Exits 1 when any error-level finding exists, 0 otherwise.',
  '',
  'Options',
  '      --rules <list>      Comma-separated rule ids (default: all)',
  '      --json              Print diagnostics as JSON',
  '      --quiet             Suppress output; exit code still reflects findings',
  '  -h, --help              Show this help',
  ''
].join('\n');

function fail(message) {
  process.stderr.write('upkram: ' + message + '\n');
  process.exitCode = 1;
}

function parseArgs(argv) {
  var opts = {
    file: null,
    output: null,
    preset: null,
    standalone: false,
    title: null,
    css: null,
    check: false
  };
  var rest = [];

  for (var i = 0; i < argv.length; i++) {
    var arg = argv[i];
    var eq;
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '-s' || arg === '--standalone') {
      opts.standalone = true;
    } else if (arg === '--check') {
      opts.check = true;
    } else if (arg === '--gfm') {
      opts.preset = 'gfm';
    } else if (arg === '--commonmark') {
      opts.preset = 'commonmark';
    } else if ((eq = arg.indexOf('=')) > 0 && arg.slice(0, 2) === '--') {
      applyValue(opts, arg.slice(0, eq), arg.slice(eq + 1));
    } else if (arg === '-o' || arg === '--output' || arg === '-p' || arg === '--preset' ||
               arg === '--title' || arg === '--css') {
      var value = argv[++i];
      if (value === undefined) throw new Error('missing value for ' + arg);
      applyValue(opts, arg, value);
    } else if (arg === '-') {
      rest.push('-');
    } else if (arg.charAt(0) === '-' && arg !== '-') {
      throw new Error('unknown option ' + arg);
    } else {
      rest.push(arg);
    }
  }

  if (rest.length > 1) throw new Error('expected at most one input file, got ' + rest.join(' '));
  if (rest.length === 1) opts.file = rest[0];
  return opts;
}

function applyValue(opts, flag, value) {
  if (flag === '-o' || flag === '--output') opts.output = value;
  else if (flag === '-p' || flag === '--preset') opts.preset = value;
  else if (flag === '--title') opts.title = value;
  else if (flag === '--css') opts.css = value;
  else throw new Error('unknown option ' + flag);
}

var PRESETS = { commonmark: 1, 'gfm-core': 1, gfm: 1 };

function buildOptions(opts) {
  var config = {};
  if (opts.preset) {
    if (!PRESETS[opts.preset]) {
      throw new Error('unknown preset "' + opts.preset + '" (expected commonmark, gfm-core or gfm)');
    }
    config.preset = opts.preset;
  }
  return config;
}

function readInput(file) {
  if (!file || file === '-') {
    if (process.stdin.isTTY) {
      throw new Error('no input: pass a file path or pipe Markdown into stdin');
    }
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function standalone(body, opts, sourceName) {
  var title = opts.title || (sourceName && sourceName !== '-' ? path.basename(sourceName, path.extname(sourceName)) : 'Untitled');
  var css = opts.css ? '  <link rel="stylesheet" href="' + escapeHtml(opts.css) + '">\n' : '';
  return [
    '<!DOCTYPE html>',
    '<html lang="zh-CN">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>' + escapeHtml(title) + '</title>',
    css + '</head>',
    '<body>',
    '<main class="upkram-body">',
    body,
    '</main>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

/** Run error-diagnostic gate; write findings to stderr so stdout stays clean HTML. */
function checkMarkdown(markdown) {
  if (typeof upkram.lintMarkdown !== 'function') return 0;
  var diags;
  try { diags = upkram.lintMarkdown(markdown, {}) || []; }
  catch (e) { process.stderr.write('upkram: lint failed: ' + e.message + '\n'); return 1; }
  var errors = diags.filter(function (d) { return d && d.severity === 'error'; });
  errors.forEach(function (d) {
    var loc = d.position ? d.position.start.line + ':' + d.position.start.column : '-';
    process.stderr.write(loc + '\terror\t' + d.rule + '\t' + d.message + '\n');
  });
  return errors.length ? 1 : 0;
}

/** `upkram lint <file>` — lint diagnostics with exit-code gate. */
function lintMain(argv) {
  var opts = { file: null, rules: null, json: false, quiet: false, help: false };
  for (var i = 0; i < argv.length; i++) {
    var a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--quiet') opts.quiet = true;
    else if (a === '-') opts.file = '-';
    else if (a.indexOf('--rules=') === 0) opts.rules = a.slice(8).split(',').filter(Boolean);
    else if (a === '--rules') {
      var v = argv[++i];
      if (v === undefined) { fail('missing value for --rules'); return; }
      opts.rules = v.split(',').filter(Boolean);
    } else if (a.charAt(0) === '-') { fail('unknown lint option ' + a); process.stderr.write('\n' + LINT_HELP); return; }
    else if (opts.file === null) opts.file = a;
    else { fail('expected at most one input file, got ' + a); return; }
  }

  if (opts.help) { process.stdout.write(LINT_HELP); return; }
  if (!opts.file) { process.stderr.write(LINT_HELP); process.exitCode = 2; return; }

  var markdown;
  try { markdown = readInput(opts.file); }
  catch (err) { fail(err.message); return; }

  var diags;
  try {
    diags = upkram.lintMarkdown(markdown, {}, opts.rules ? { rules: opts.rules } : undefined) || [];
  } catch (err) { fail('lint failed: ' + err.message); return; }

  if (opts.json) console.log(JSON.stringify(diags, null, 2));
  else if (!opts.quiet) {
    diags.forEach(function (d) {
      var loc = d.position ? d.position.start.line + ':' + d.position.start.column : '-';
      console.log(loc + '\t' + d.severity + '\t' + d.rule + '\t' + d.message);
    });
    if (!diags.length) console.log('OK: no lint findings');
  }
  process.exitCode = diags.some(function (d) { return d && d.severity === 'error'; }) ? 1 : 0;
}

function main(argv) {
  // 子命令分流：不触碰原有渲染参数解析，保证渲染行为零回归。
  if (argv[0] === 'lint') { lintMain(argv.slice(1)); return; }
  var opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    fail(err.message);
    process.stderr.write('\n' + HELP);
    return;
  }

  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }
  if (opts.version) {
    process.stdout.write(VERSION + '\n');
    return;
  }

  var config;
  var markdown;
  try {
    config = buildOptions(opts);
    markdown = readInput(opts.file);
  } catch (err) {
    fail(err.message);
    return;
  }

  var html;
  try {
    html = upkram.renderMarkdown(markdown, config);
  } catch (err) {
    fail('render failed: ' + (err && err.message ? err.message : String(err)));
    return;
  }

  if (opts.standalone) html = standalone(html, opts, opts.file);
  if (html.charAt(html.length - 1) !== '\n') html += '\n';

  if (opts.output) {
    try {
      fs.writeFileSync(opts.output, html, 'utf8');
    } catch (err) {
      fail('cannot write ' + opts.output + ': ' + err.message);
    }
    return;
  }

  process.stdout.write(html);
  if (opts.check) {
    var rc = checkMarkdown(markdown);
    if (rc) process.exitCode = 1;
  }
}

if (require.main === module) {
  process.stdout.on('error', function (err) {
    if (err && err.code === 'EPIPE') process.exit(0);
    throw err;
  });
  main(process.argv.slice(2));
}

module.exports = { main: main, lintMain: lintMain, parseArgs: parseArgs, VERSION: VERSION };
