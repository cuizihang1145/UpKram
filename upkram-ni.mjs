// ESM entry (SSR / no-interaction build). 100% CommonMark + GFM conformance.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('./upkram-ni.js');
export default api;
export const {
  renderMarkdown, renderMarkdownWithMeta, parseToAst, tokenizeInline,
  validate, validateSecurity, lintMarkdown, lintRules,
  countWords, markdownToPlainText, initScrollFade,
  usePlugin, listPlugins, pluginErrors, clearPluginErrors,
  registerLintRule, unregisterLintRule, listLintRules, VERSION
} = api;
