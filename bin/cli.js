#!/usr/bin/env node
/**
 * UpKram CLI — render Markdown to HTML.
 *
 *   upkram input.md > out.html
 *   cat input.md | upkram > out.html
 *   upkram input.md --preset gfm -o out.html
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
  '  upkram [options] [file]',
  '',
  '  Reads Markdown from <file>, or from stdin when <file> is omitted or "-",',
  '  and writes rendered HTML to stdout.',
  '',
  'Options',
  '  -o, --output <file>     Write to <file> instead of stdout',
  '  -p, --preset <name>     commonmark | gfm-core | gfm  (standard-only output)',
  '      --gfm               Shorthand for --preset gfm',
  '      --commonmark        Shorthand for --preset commonmark',
  '  -s, --standalone        Wrap the fragment in a complete HTML document',
  '      --title <text>      <title> for --standalone (default: input file name)',
  '      --css <href>        Stylesheet link for --standalone',
  '  -h, --help              Show this help',
  '  -v, --version           Print the version',
  '',
  'Examples',
  '  upkram README.md > README.html',
  '  upkram post.md --preset gfm -s --title "Post" --css upkram-all.css -o post.html',
  '  echo "# hi" | upkram --preset commonmark',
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
    css: null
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

function main(argv) {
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
}

if (require.main === module) {
  process.stdout.on('error', function (err) {
    if (err && err.code === 'EPIPE') process.exit(0);
    throw err;
  });
  main(process.argv.slice(2));
}

module.exports = { main: main, parseArgs: parseArgs, VERSION: VERSION };
