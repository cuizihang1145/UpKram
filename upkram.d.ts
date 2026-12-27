/** UpKram — a serious Markdown/GFM engine with 100% CommonMark and GFM conformance. */

export interface SourcePoint {
  /** 1-based line number. */
  line: number;
  /** 1-based column number. */
  column: number;
  /** 0-based character offset into the source string. */
  offset: number;
}

export interface SourcePosition {
  start: SourcePoint;
  end: SourcePoint;
}

export interface Config {
  /** One-switch standard conformance mode. */
  preset?: 'commonmark' | 'gfm-core' | 'gfm';
  html?: boolean;
  gfm?: boolean;
  table?: boolean;
  tasklist?: boolean;
  strike?: boolean;
  autolink?: boolean;
  gfmsingletilde?: boolean;
  disallowedhtml?: boolean;
  breaks?: boolean;
  smartypants?: boolean;
  wikilink?: boolean;
  lazycontinuation?: boolean;
  footnote?: boolean;
  math?: boolean;
  containers?: boolean;
  stripContainerChrome?: boolean;
  toc?: boolean;
  anchor?: boolean;
  links?: boolean;
  emoji?: boolean;
  decorations?: boolean;
  hljs?: boolean;
  katex?: boolean;
  mermaid?: boolean;
  [key: string]: unknown;
}

export interface RenderOptions extends Config {
  seed?: string;
  lang?: string;
  i18n?: string | Record<string, string>;
  env?: Record<string, unknown>;
  locked?: string[];
}

export interface AstNode {
  type: string;
  position?: SourcePosition;
  value?: string;
  children?: AstNode[];
  items?: AstNode[];
  [key: string]: unknown;
}

export interface ValidateWarning {
  type: string;
  message?: string;
  line?: number;
  kind?: string;
  key?: string;
  value?: string;
  attribute?: string;
  container?: string;
  [key: string]: unknown;
}

export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintDiagnostic {
  rule: string;
  severity: LintSeverity;
  message: string;
  position?: SourcePosition;
  [key: string]: unknown;
}

export interface LintRuleMeta {
  severity: LintSeverity;
  message: string;
  /** Human-readable explanation of when the rule fires and how to fix it. */
  description?: string;
  /** Whether the rule ships an auto-fix hint (currently informational only). */
  fixable?: boolean;
  /** True for rules added at runtime through `registerLintRule`. */
  custom?: boolean;
  /** Rule id, present on entries returned by `listLintRules()`. */
  id?: string;
}

/** Signature of a custom lint rule body passed to `registerLintRule`. */
export type LintRuleCheck = (
  ast: AstNode,
  source: string,
  report: (position: SourcePosition | null, data?: Record<string, unknown>, extra?: Record<string, unknown>) => void
) => void;

/** A plugin hook or renderer threw; captured instead of breaking rendering. */
export interface PluginError {
  plugin: string;
  hook: string;
  error: string;
}

/** Descriptor returned by `listPlugins(true)`. */
export interface PluginInfo {
  name: string;
  renderers: string[];
  before: boolean;
  after: boolean;
  config: Config | null;
}

export interface LintOptions {
  rules?: string[];
  severity?: Record<string, LintSeverity>;
}

export interface Plugin {
  name?: string;
  /** Override renderers by node type. */
  renderers?: Record<string, (node: AstNode, ctx: unknown) => string>;
  /** Transform output before/after the standard render. */
  before?: (html: string, ctx: unknown) => string | void;
  after?: (html: string, ctx: unknown) => string | void;
  config?: Config;
}

export interface MetaResult {
  html: string;
  meta: Record<string, unknown>;
}

/** Engine version, e.g. `"1.0.15"`. Mirrors `package.json` `version`. */
export const VERSION: string;

/** Render Markdown to HTML (SSR / no-interaction build). */
export function renderMarkdown(markdown: string, options?: RenderOptions): string;
/** Render Markdown and collect `:::meta` metadata. */
export function renderMarkdownWithMeta(markdown: string, options?: RenderOptions): MetaResult;
/** Parse to a frozen, read-only AST (positions included). */
export function parseToAst(markdown: string, options?: RenderOptions): AstNode;
/** Tokenize inline Markdown to frozen tokens (positions included). */
export function tokenizeInline(text: string, options?: RenderOptions, tokenOptions?: { noAbbr?: boolean }): AstNode[];
/** Structural and security validation. */
export function validate(markdown: string, options?: RenderOptions): ValidateWarning[];
/** Security-only validation (unsafe URLs, QR privacy, parse errors). */
export function validateSecurity(markdown: string, options?: RenderOptions): ValidateWarning[];
/** Count words (CJK characters count as one word each). */
export function countWords(markdown: string): number;
/** Convert Markdown to plain text. */
export function markdownToPlainText(markdown: string): string;
/** Lint Markdown with source-positioned diagnostics. */
export function lintMarkdown(markdown: string, options?: RenderOptions, lintOptions?: LintOptions): LintDiagnostic[];
/** Register a plugin; returns a disposer that unregisters it. */
export function usePlugin(plugin: Plugin): () => void;
/** Names of currently registered plugins (pass `true` for full descriptors). */
export function listPlugins(): string[];
export function listPlugins(details: true): PluginInfo[];
export function listPlugins(details?: boolean): string[] | PluginInfo[];
/** Plugin hook/renderer errors captured during rendering (newest last). */
export function pluginErrors(): PluginError[];
/** Clear the captured plugin error list. */
export function clearPluginErrors(): void;
/**
 * Register a custom lint rule. `check` receives the parsed AST, the normalised
 * source and a `report(position, data, extra)` callback. Returns a disposer.
 * @throws TypeError when `id` or `check` is invalid, or when `id` collides with a built-in rule.
 */
export function registerLintRule(
  id: string,
  meta: Omit<LintRuleMeta, 'custom' | 'id'>,
  check: LintRuleCheck
): () => void;
/** Remove a custom lint rule. Returns whether it existed. */
export function unregisterLintRule(id: string): boolean;
/** All registered rules (built-in + custom) with metadata. */
export function listLintRules(): Record<string, LintRuleMeta>;
/** Scroll-fade initialiser (browser only; no-op in SSR). */
export function initScrollFade(root?: Element | Document | null): void;

export const lintRules: Record<string, LintRuleMeta>;

/** Full interactive build only. */
export function mountMarkdown(...args: unknown[]): unknown;
/** Full interactive build only. Bind interactions to server-rendered HTML without re-rendering it. */
export function hydrateMarkdown(...args: unknown[]): unknown;
export function openLightbox(...args: unknown[]): unknown;
export function initImageLazyLoad(...args: unknown[]): unknown;
export function initVideoLazyLoad(...args: unknown[]): unknown;
export function initCodeHighlight(...args: unknown[]): unknown;
export function initMath(...args: unknown[]): unknown;
export function initMermaid(...args: unknown[]): unknown;
export function simpleHtmlToMarkdown(html: string): string;

declare const api: {
  VERSION: typeof VERSION;
  renderMarkdown: typeof renderMarkdown;
  renderMarkdownWithMeta: typeof renderMarkdownWithMeta;
  parseToAst: typeof parseToAst;
  tokenizeInline: typeof tokenizeInline;
  validate: typeof validate;
  validateSecurity: typeof validateSecurity;
  countWords: typeof countWords;
  markdownToPlainText: typeof markdownToPlainText;
  lintMarkdown: typeof lintMarkdown;
  lintRules: typeof lintRules;
  registerLintRule: typeof registerLintRule;
  unregisterLintRule: typeof unregisterLintRule;
  listLintRules: typeof listLintRules;
  usePlugin: typeof usePlugin;
  listPlugins: typeof listPlugins;
  pluginErrors: typeof pluginErrors;
  clearPluginErrors: typeof clearPluginErrors;
  initScrollFade: typeof initScrollFade;
  mountMarkdown?: typeof mountMarkdown;
  hydrateMarkdown?: typeof hydrateMarkdown;
  openLightbox?: typeof openLightbox;
  initImageLazyLoad?: typeof initImageLazyLoad;
  initVideoLazyLoad?: typeof initVideoLazyLoad;
  initCodeHighlight?: typeof initCodeHighlight;
  initMath?: typeof initMath;
  initMermaid?: typeof initMermaid;
  simpleHtmlToMarkdown?: typeof simpleHtmlToMarkdown;
};
export default api;
