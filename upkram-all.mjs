// ESM entry (full interactive build). Requires a DOM in the browser.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('./upkram-all.js');
export default api;
export const {
  renderMarkdown, renderMarkdownWithMeta, parseToAst, tokenizeInline,
  validate, validateSecurity, lintMarkdown, lintRules,
  countWords, markdownToPlainText, initScrollFade,
  usePlugin, listPlugins, pluginErrors, clearPluginErrors,
  registerLintRule, unregisterLintRule, listLintRules, VERSION,
  mountMarkdown, openLightbox, initImageLazyLoad, initVideoLazyLoad,
  initCodeHighlight, initMath, initMermaid, simpleHtmlToMarkdown
} = api;
