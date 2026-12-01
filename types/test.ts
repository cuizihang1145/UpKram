/**
 * 类型声明编译用例：确保 upkram.d.ts 可被 TypeScript 解析，且公开 API 的
 * 签名与运行时一致。此文件不执行，`tsc --noEmit` 只做静态检查。
 */
import upkram, {
  VERSION, Config, RenderOptions, AstNode, LintDiagnostic, Plugin, MetaResult,
  renderMarkdown, renderMarkdownWithMeta, parseToAst, tokenizeInline,
  validate, validateSecurity, countWords, markdownToPlainText,
  lintMarkdown, lintRules, usePlugin, listPlugins, pluginErrors, clearPluginErrors,
  registerLintRule, unregisterLintRule, listLintRules
} from '../upkram';

// 版本是字符串
const version: string = VERSION;
const runtimeVersion: string = upkram.VERSION;

// 配置对象：preset 联合类型 + 索引签名
const cfg: Config = { preset: 'commonmark', breaks: false, gfm: true, customKey: 42 };
const opts: RenderOptions = { ...cfg, seed: 'abc', lang: 'zh', i18n: { foo: 'bar' } };

// 核心渲染
const html: string = renderMarkdown('# hi', opts);
const meta: MetaResult = renderMarkdownWithMeta('---\ntitle: t\n---\n', opts);
const metaTitle: string = meta.html;
const metaObj: Record<string, unknown> = meta.meta;

// AST / Token
const ast: AstNode = parseToAst('# hi');
const tokens: AstNode[] = tokenizeInline('**bold**');

// 安全 / 校验
const warnings = validate(html);
const safeWarnings = validateSecurity('<img src="javascript:alert(1)">');
const words: number = countWords('中文 hello');
const plain: string = markdownToPlainText('# hi');

// Lint
const diags: LintDiagnostic[] = lintMarkdown(html, opts, { rules: [], severity: {} });
const ruleMeta = listLintRules();
const rules: Record<string, typeof ruleMeta[string]> = lintRules;

// 插件：注册后返回卸载函数
const plugin: Plugin = {
  name: 'typed-plugin',
  renderers: { heading: (node: AstNode, ctx: unknown): string => '<h1>' + node.type + '</h1>' },
  before: (h: string): string => h,
  after: (h: string): string => h,
  config: cfg
};
let dispose: () => void = usePlugin(plugin);
dispose = () => {};
const names: string[] = listPlugins();
const detailed = listPlugins(true);
const pluginName: string | undefined = detailed.length ? detailed[0].name : undefined;
const pluginErrorsList = pluginErrors();
clearPluginErrors();

const unregisterTypedRule: () => void = registerLintRule(
  'typed-rule',
  { severity: 'warning', message: 'typed rule', description: 'test' },
  (ast: AstNode, source: string, report): void => {
    void [ast, source];
    report(null);
  }
);
unregisterTypedRule();
const removed: boolean = unregisterLintRule('typed-rule');

// 默认导出的 api 对象
const apiRender: string = upkram.renderMarkdown('# hi');

// 确保所有变量被使用（tsc noUnusedLocals 若开启也不会报错）
void [version, runtimeVersion, html, metaTitle, metaObj, ast, tokens, warnings,
  safeWarnings, words, plain, diags, rules, names, pluginName, pluginErrorsList,
  removed, apiRender, dispose];
