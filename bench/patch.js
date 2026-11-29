// Repeatable patcher: rebuilds upkram-all.js from upkram-all.js.orig.
// All changes are opt-in where they change default behavior; see notes below.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const NEW_LOCALES = require('./i18n-new.js');
function localeSource() {
  return Object.keys(NEW_LOCALES).map((lang) => {
    const d = NEW_LOCALES[lang];
    const main = Object.keys(d.main).map((k) => JSON.stringify(k) + ':' + JSON.stringify(d.main[k])).join(',');
    const extra = Object.keys(d.extra).map((k) => 'I18N_DICT[' + JSON.stringify(lang) + '][' + JSON.stringify(k) + ']=' + JSON.stringify(d.extra[k]) + ';').join('');
    return 'I18N_DICT[' + JSON.stringify(lang) + ']={' + main + '};' + extra;
  }).join('');
}
let s = fs.readFileSync(path.join(root, 'upkram-all.js.orig'), 'utf8');
const patches = [];
function rep(label, from, to, count) {
  const n = s.split(from).length - 1;
  if (n !== (count || 1)) throw new Error(label + ': expected ' + (count || 1) + ' match(es), got ' + n);
  s = s.split(from).join(to);
  patches.push(label);
}

// ---- shared helpers ----
const helpers = [
  'var CM_PRESET={html:false,smartypants:false,breaks:false,zoom:false,emoji:false,decorations:false,anchor:false,links:false,toc:false,chat:false,scr:false,abbr:false,blanklines:false,autocollage:false,headingline:false,dropcap:false,lazycontinuation:false,tableexport:false};',
  'function __cmHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}',
  'function __cmPluralForm(lang,n){var l=String(lang||"").toLowerCase();n=Math.abs(Number(n)||0);if(l==="ru"||l==="ru-ru"){var m10=n%10,m100=n%100;if(m10===1&&m100!==11)return "one";if(m10>=2&&m10<=4&&(m100<12||m100>14))return "few";return "many"}return n===1?"one":"other"}',
  'function __cmI18nPick(dict,key,params,lang){var v=dict&&dict[key];if(v===undefined)v=I18N_DICT["zh-CN"]&&I18N_DICT["zh-CN"][key];if(v===undefined)return key;if(v&&typeof v==="object"&&params&&params.n!==undefined){var f=__cmPluralForm(lang,params.n);v=v[f]!==undefined?v[f]:(v.other!==undefined?v.other:(v.many!==undefined?v.many:(v.few!==undefined?v.few:v.one)))}var out=String(v);if(params){for(var pk in params)out=out.split("{"+pk+"}").join(String(params[pk]))}return out}',
  'function __cmSafeImgSrc(src){var v=String(src==null?"":src).trim();if(!v)return v;if(/^data:text\\//i.test(v))return "";if(/^data:image\\/(?:png|jpe?g|gif|webp|avif|bmp);/i.test(v))return v;if(/^[a-z][a-z0-9+.-]*:/i.test(v)&&!/^(?:https?|ftps?):/i.test(v))return "";return v}',
  'function __cmWs(c){return c===undefined||c===""||/\\s/.test(c)}',
  'function __cmPunct(c){return !!c&&/[!-\\/:-@\\[-`{-~\\u2000-\\u206f\\u2e00-\\u2e7f]/.test(c)}',
  'function __cmFlags(input,pos,len,ch){var b=pos>0?input.charAt(pos-1):"\\n",a=pos+len<input.length?input.charAt(pos+len):"\\n";var lf=!__cmWs(a)&&(!__cmPunct(a)||__cmWs(b)||__cmPunct(b));var rf=!__cmWs(b)&&(!__cmPunct(b)||__cmWs(a)||__cmPunct(a));return{co:ch==="_"?(lf&&(!rf||__cmPunct(b))):lf,cc:ch==="_"?(rf&&(!lf||__cmPunct(a))):rf}}',
  'function __cmEmOk(m,ch,openLen,closeLen){var input=m.input||"",p=m.index||0;if(p>0&&input.charAt(p-1)===ch)return false;var cp=p+m[0].length-closeLen;if(cp+closeLen<input.length&&input.charAt(cp+closeLen)===ch)return false;if(!__cmFlags(input,p,openLen,ch).co)return false;return __cmFlags(input,cp,closeLen,ch).cc}',
  'function __cmHasHardBreak(s){return typeof s==="string"&&/(?: {2,}|\\\\)$/.test(s)}',
  'function __cmMergeParaLines(lines){var out=[],joined=[],i=0;while(i<lines.length){var runMatch=lines[i].match(/(`+)/);var run=runMatch?runMatch[1].length:0;var closeRe=run?new RegExp("(^|[^`])`{"+run+",}(?!`)"):null;if(run&&closeRe&&!closeRe.test(lines[i].slice(run))){var buf=lines[i],j=i+1;while(j<lines.length){buf+="\\n"+lines[j];var hit=closeRe.test(lines[j]);j++;if(hit)break}out.push(buf);for(var k=i;k<j;k++)joined.push(k>i);i=j}else{out.push(lines[i]);joined.push(false);i++}}return{lines:out,joined:joined}}'
].join('\n') + '\n';
rep('insert helpers', 'function createContext(userConfig){', helpers + 'function createContext(userConfig){');

// ---- P0: deterministic ids + seed + commonmark preset ----
rep('createContext preset', 'function createContext(userConfig){var config=Object.assign({},DEFAULT_CONFIG);',
  'function createContext(userConfig){var config=Object.assign({},DEFAULT_CONFIG);if(userConfig&&userConfig.preset===\'commonmark\')Object.assign(config,CM_PRESET);');
rep('stamp fallback', 'stamp:Date.now()', "stamp:__cmHash('upkram')");
rep('render stamp', 'var ctx=createContext(userConfig);preScanRefLinks(markdown,ctx);',
  "var ctx=createContext(userConfig);ctx.stamp=(userConfig&&userConfig.seed!==undefined)?String(userConfig.seed):__cmHash(markdown);preScanRefLinks(markdown,ctx);");
rep('render preset after config reset', 'var ast=parseBlocks(markdown,ctx);ctx.config=Object.assign({},DEFAULT_CONFIG);',
  "var ast=parseBlocks(markdown,ctx);ctx.config=Object.assign({},DEFAULT_CONFIG);if(userConfig&&userConfig.preset==='commonmark')Object.assign(ctx.config,CM_PRESET);");
rep('validate stamp', 'var ctx=createContext(userConfig);try{preScanRefLinks(md,ctx);',
  "var ctx=createContext(userConfig);ctx.stamp=(userConfig&&userConfig.seed!==undefined)?String(userConfig.seed):__cmHash(md);try{preScanRefLinks(md,ctx);");
rep('mdPlain stamp', 'var ctx=createContext();preScanRefLinks(md,ctx);',
  'var ctx=createContext();ctx.stamp=__cmHash(md);preScanRefLinks(md,ctx);');

// ---- P0: meta directive must not be treated as a nested container ----
rep('meta inContainer', 'ctx.inContainer=true;', "ctx.inContainer=(cType==='meta')?false:true;");

// ---- P0: image src scheme filter (html:false also blocks data:text/html) ----
rep('image src filter', 'var st=imageStyle(node);',
  'var st=imageStyle(node);var __isrc=__cmSafeImgSrc(node.src);if(__isrc!==node.src)node=Object.assign({},node,{src:__isrc});');

// ---- P1: collapsed image reference ![alt] ----
rep('collapsed image ref', "'!':[INLINE_RULES[4],INLINE_RULES[5],INLINE_RULES[6],INLINE_RULES[7]]",
  "'!':[{re:/!\\[((?:\\\\.|[^\\[\\]])+)\\](?!\\[|\\(|:)/y,build:function(m,ctx){var label=normalizeRefLabel(m[1].replace(/\\\\(.)/g,'$1'));var def=ctx.refLinks[label];if(!def)return null;return{type:'image',alt:m[1].replace(/\\\\(.)/g,'$1'),src:def.url,title:def.title||'',width:'',height:''}}},INLINE_RULES[4],INLINE_RULES[5],INLINE_RULES[6],INLINE_RULES[7]]");
rep('image alt is plain text',
  "alt:m[1].replace(/\\\\(.)/g,'$1')",
  "alt:extractTextFromNodes(parseInline(m[1].replace(/\\\\(.)/g,'$1'),ctx,true))",
  3);
rep('inline image rule exposes ctx',
  "build:function(m){var __flip='';",
  "build:function(m,ctx){var __flip='';");

// ---- P1: CommonMark delimiter flanking rules ----
rep('triple emphasis flanking',
  "build:function(m,ctx){if(m[1]!==undefined)return{type:'emphasis',children:[{type:'strong',children:parseInline(m[1],ctx)}]};",
  "build:function(m,ctx){var __k=m[1]!==undefined?3:2;if(!__cmEmOk(m,'*',__k,__k))return{type:'text',value:m[0]};if(m[1]!==undefined)return{type:'emphasis',children:[{type:'strong',children:parseInline(m[1],ctx)}]};");
rep('underscore strong flanking',
  "build:function(m,ctx){return{type:'strong',children:parseInline(m[1],ctx)}}},{re:/\\*(?!\\*)",
  "build:function(m,ctx){if(!__cmEmOk(m,'_',2,2))return{type:'text',value:m[0]};return{type:'strong',children:parseInline(m[1],ctx)}}},{re:/\\*(?!\\*)");
rep('star emphasis flanking',
  "build:function(m,ctx){return{type:'emphasis',children:parseInline(m[1],ctx)}}},{re:/(?<![\\w\\u4e00-\\u9fa5])_(?!\\s)",
  "build:function(m,ctx){if(!__cmEmOk(m,'*',1,1))return{type:'text',value:m[0]};return{type:'emphasis',children:parseInline(m[1],ctx)}}},{re:/(?<![\\w\\u4e00-\\u9fa5])_(?!\\s)");
rep('underscore emphasis flanking',
  "build:function(m,ctx){return{type:'emphasis',children:parseInline(m[1],ctx)}}},{re:/~~(.*?)~~/y",
  "build:function(m,ctx){if(!__cmEmOk(m,'_',1,1))return{type:'text',value:m[0]};return{type:'emphasis',children:parseInline(m[1],ctx)}}},{re:/~~(.*?)~~/y");

// ---- P1: recursion guard ----
rep('inline depth guard open', 'function parseInline(text,ctx,noAbbr){var __emSaves=null;',
  "function parseInline(text,ctx,noAbbr){ctx.__cmDepth=(ctx.__cmDepth||0)+1;if(ctx.__cmDepth>32){ctx.__cmDepth--;return[{type:'text',value:String(text)}]}try{var __emSaves=null;");
rep('inline depth guard close', 'flush();return nodes}function splitSuffix',
  'flush();return nodes}finally{ctx.__cmDepth--;}}function splitSuffix');

// ---- P1: multiline code spans inside paragraphs ----
rep('flushPara header', 'function flushPara(){if(!para.length)return;var children=[];var __ph=false;for(var k=0;k<para.length;k++){if(k>0){if(__ph||ctx.config.breaks)children.push({type:\'break\'})',
  'function flushPara(){if(!para.length)return;var children=[];var __ph=false;var __cmPara=__cmMergeParaLines(para);for(var k=0;k<__cmPara.lines.length;k++){if(k>0){if(!__cmPara.joined[k]&&(__ph||ctx.config.breaks))children.push({type:\'break\'})');
rep('flushPara separator', "else children.push({type:'text',value:' '})}var __p=para[k];",
  "else if(!__cmPara.joined[k])children.push({type:'text',value:' '})}var __p=__cmPara.lines[k];");
rep('flushPara hard1', 'if(k<para.length-1&&__p.charCodeAt(__p.length-1)===92)', 'if(k<__cmPara.lines.length-1&&__p.charCodeAt(__p.length-1)===92)');
rep('flushPara hard2', 'else if(k<para.length-1&&__p.length>=2', 'else if(k<__cmPara.lines.length-1&&__p.length>=2');

// ---- P1: hard break followed by indented line is a continuation ----
rep('hard break continuation', "if(!listStack.length&&/^(    |\\t)/.test(line)&&!/^\\s*([-*+]|\\d+[.)])\\s+/.test(line)){endAll();",
  "if(!listStack.length&&para.length&&__cmHasHardBreak(para[para.length-1])){para.push(line.replace(/^[ \\t]+/,''));i++;continue}if(!listStack.length&&/^(    |\\t)/.test(line)&&!/^\\s*([-*+]|\\d+[.)])\\s+/.test(line)){endAll();");

// ---- P1: unclosed fenced code block runs to EOF ----
rep('unclosed fence', 'if(j<lines.length){endAll();', 'if(true){j=Math.min(j,lines.length);endAll();');

// ---- P1: consume continuation lines of link reference definitions ----
rep('link def continuation',
  "if(__rmk){if(__rmk[1]==='*'||ctx.refLinks[normalizeRefLabel(__rmk[2].replace(/\\\\(.)/g,'$1'))]){endAll();i++;continue}}",
  "if(__rmk){if(__rmk[1]==='*'||ctx.refLinks[normalizeRefLabel(__rmk[2].replace(/\\\\(.)/g,'$1'))]){endAll();i++;var __dt=0;while(i<lines.length&&__dt<3&&/^\\s+(?:<?[^\\s>]+>?(?:[ \\t]+(?:\"[^\"]*\"|'[^']*'\\([^)]*\\)))?|(?:\"[^\"]*\"|'[^']*'|\\([^)]*\\)))[ \\t]*$/.test(lines[i])){i++;__dt++}continue}}");

// ---- P1: reference definitions with URL on the next line (spaces allowed in <>) ----
rep('ref next-line url regex',
  "var __nm=__nl.match(/^\\s+<?([^\\s>]+)>?(?:[ \\t]+(?:\"([^\"]*)\"|'([^']*)'|\\(([^)]*)\\)))?[ \\t]*$/);",
  "var __nm=__nl.match(/^\\s*(?:<([^>]*)>|(\\S+))(?:[ \\t]+(?:\"([^\"]*)\"|'([^']*)'|\\(([^)]*)\\)))?[ \\t]*$/);");
rep('ref next-line url groups',
  '__urlRaw=__nm[1];__titleRaw=__nm[2]||__nm[3]||__nm[4]||\'\';',
  "__urlRaw=__nm[1]!==undefined?__nm[1]:__nm[2];__titleRaw=__nm[3]||__nm[4]||__nm[5]||'';");
rep('ref url encoding', 'var __refUrl=String(__urlRaw).replace(/', "var __refUrl=String(__urlRaw).replace(/ /g,'%20').replace(/");

// ---- i18n: plural-aware lookup + five new locales ----
rep('relTime uses plural lookup',
  "var T=function(k,p){var s=dict[k];if(s===undefined)s=I18N_DICT['zh-CN'][k]||k;if(p){for(var pk in p)s=s.split('{'+pk+'}').join(String(p[pk]))}return s};",
  'var T=function(k,p){return __cmI18nPick(dict,k,p,lang)};');
rep('i18nT plus new locales',
  "function __i18nT(ctx,key,params){var d=ctx&&ctx.i18n?ctx.i18n:I18N_DICT['zh-CN'];var s=d[key];if(s===undefined)s=I18N_DICT['zh-CN'][key];if(s===undefined)s=key;if(params){for(var __pk in params)s=s.split('{'+__pk+'}').join(String(params[__pk]))}return s}",
  localeSource() + "function __i18nT(ctx,key,params){return __cmI18nPick(ctx&&ctx.i18n?ctx.i18n:I18N_DICT['zh-CN'],key,params,ctx&&ctx.langKey)}");

fs.writeFileSync(path.join(root, 'upkram-all.js'), s);
console.log('Applied ' + patches.length + ' patches:');
patches.forEach((p) => console.log('  - ' + p));
console.log('size', s.length);
