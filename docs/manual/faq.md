# 常见问题

> [README](../../README.md) · [手册索引](README.md)

## 为什么换行都变成了 `<br />`？

默认 `breaks:true`。要标准行为，设 `breaks:false` 或 `preset:'commonmark'`。

## 为什么引号没有变成弯引号？

智能标点默认关闭（`smartypants:false`）：直引号保持原样、`--`/`---`/`...` 也不转换；**英文双引号字符会被 HTML 转义为 `&quot;`**，而英文单引号 `'` 实测保持原样（例如源码写 `"a" 'b'`，默认输出 `<p>&quot;a&quot; 'b'</p>`）——这是文本节点 `At.text` 最后统一走 `i()`（`esc()`）转义的正常行为。想要弯引号与 `–`/`—`/`…` 替换，传 `{ smartypants: true }`。

## 为什么代码块不是 `<pre><code>`？

因为 `upkram-all.js` 在**默认配置**下把每个围栏包装成带行号、复制、折叠按钮的 `.code-block-wrapper`。三种办法：

- `preset: 'commonmark'` / `'gfm'`：预设会关闭 `codewidget`，完整版也输出标准 `<pre><code class="language-x">`。
- `{ codewidget: false }`：只想关这一项时用。
- 换 `upkram-ni.js`：它默认输出裸 `<pre><code class="language-x">`（无语言时 `class="language-text"`，`<code>` 文本末尾不带换行；无 meta 时不带 `data-meta`，有 `title=…` 等 meta 才加 `data-meta`）；带 `[!code …]` 行标记、`hl=` 或 `{1,3}` 花括号高亮时升级成简化 wrapper（无统计列），`diff` 语言默认直接输出带行号、行数统计（`code-stats` 仅行数一项）和复制按钮的 wrapper。`codewidget:false` 优先级最高，上述语法都强制输出裸 `<pre><code>`。

## 如何关闭原始 HTML？

```js
renderMarkdown(md, { html: false });
```

注意它是转义显示，不是删除。

## 如何去掉复制按钮或外链箭头？

```js
renderMarkdown(md, { copy: false, links: false });
```

`copy` 只去掉代码块头部的复制按钮（`::copy` 自带的小图标不受影响），且在整篇渲染完成后统一处理，属于文档级开关；`links` 在渲染每个链接时读取，可用 `:::cfg` 从某一段开始关闭。

## 如何读取元数据？

```js
const { meta } = renderMarkdownWithMeta(md);
```

## 如何检测未闭合容器？

```js
const warnings = validate(md);
const unclosed = warnings.filter(w => w.type === 'unclosed');
```

## 如何让 SSR 与浏览器结果一致？

不要传随机 `seed`；默认的内容哈希已经稳定。KaTeX 与 Emoji 会改变渲染结果，SSR 与客户端要保持同样的加载状态。

## 为什么标题单击不折叠？

设计如此：单击展开，双击折叠。展开状态下单击只会启动 400ms 计时器，不会折叠。

## 为什么刷新后折叠状态恢复了？

折叠状态不持久化，重新挂载后只认 `{fold}` / `{nofold}` 的初始值。原文档给的自救方案有两个**源码级硬伤**，照做会失效：

1. **`.md-fold` 这个 class 根本不存在**（已在 CSS/JS 源码中全文确认无匹配）。真实的类名是：标题上的 `md-h-has-fold`（已绑定折叠的标题）与 `md-h-collapsed`（当前折叠态），被隐藏的后续兄弟节点上是 `md-h-hidden`。
2. **`data-fold-key` 每次初始化都是随机新生成的**（格式 `"upkram-fold-" + Math.random().toString(36).slice(2,10)`），跨刷新根本不固定，**不能当 localStorage 的持久化键**！每次重新挂载后所有 `data-fold-key` 都会变成全新的随机串，按它查永远查不到上次存的记录。

如果你一定要持久化折叠状态，请**用标题自身的稳定 `id`（或层级序号路径）做键**存状态，在每次 `mountMarkdown()` 完成后恢复：

```js
const root = document.getElementById('doc');
const saved = JSON.parse(localStorage.getItem('my-fold') || '{}');
KSMarkdown.mountMarkdown(root, md);

// 每个绑定了折叠的标题元素上内部挂了 __setFold(是否折叠)，这是内部接口、不保证跨版本稳定
const map = {};
root.querySelectorAll('h1.md-h-has-fold, h2.md-h-has-fold, h3.md-h-has-fold, h4.md-h-has-fold, h5.md-h-has-fold, h6.md-h-has-fold')
  .forEach(h => {
    if (h.id && typeof h.__setFold === 'function') {
      if (h.id in saved) h.__setFold(!!saved[h.id]);   // true = 折叠，false = 展开
      map[h.id] = () => h.__setFold(!h.classList.contains('md-h-collapsed'));
    }
  });
// 监听标题点击后用稳定 id 存下最新折叠状态（供下次刷新恢复）
root.addEventListener('click', () => setTimeout(() => {
  const next = {};
  root.querySelectorAll('[data-fold-key].md-h-has-fold').forEach(h => { if (h.id) next[h.id] = h.classList.contains('md-h-collapsed'); });
  localStorage.setItem('my-fold', JSON.stringify(next));
}, 0));
```

这里用 `id` 做键解决了 `data-fold-key` 随机漂移的问题；`__setFold` 仍是源码内部方法，升级大版本时建议回归验证一下折叠恢复行为。

## 为什么锚点按钮不出现？

按源码与实际浏览器验证，常见原因有四类：

1. **没有调用 `mountMarkdown()` 或 `hydrateMarkdown()`**：`renderMarkdown()` 生成的静态 HTML 里本来就不含 `.heading-anchor` 按钮，按钮完全由客户端这两步注入。
2. **用的是 `upkram-ni.js`（无交互版）**：它根本不注册任何标题交互，只引它按钮永远不会出现。
3. **本次配置传了 `anchor:false`**：`mountMarkdown(el, md, {anchor:false})` 会先写全局配置再绑定，`window.__upkramCfg.anchor` 为 `false` 时初始化直接跳过（`preset` 下 `anchor` 默认也是 `false`）。
4. **被同页"上一次渲染"的全局配置串扰**：锚点初始化检查的是全局 `window.__upkramCfg.anchor` 而不是各容器自己的配置——如果你用 `renderMarkdown` 静态生成 HTML 再调 `hydrateMarkdown`，而页面上最近一次 `renderMarkdown`/`mountMarkdown` 恰好传了 `anchor:false`，即使本次没传也会没按钮（已用无头浏览器实测复现）。把 `window.__upkramCfg.anchor` 恢复或统一各文档 `anchor` 配置即可。

另外锚点注入**不要求标题有 `id`**，`headingid:false` 时按钮照样出现（只是复制链接得到末尾 `#` 为空）。

## 为什么图标都是空白？

用的是 `upkram-nofa.css`（不含图标字体），却没在宿主页面加载完整的 Font Awesome，或加载的字体**缺字重/图标族**。UpKram 主要输出 `<i class="fas fa-…">`，但也有 `fa-regular`（如 `fa-clock`、`fa-circle-question`）和 `fab` 品牌图标（如 `fa-js`）；只加载 solid 子集时这些图标照样是空白。用 `upkram-all.css` 时内置了私有字体族的图标子集，引擎自己的图标不依赖宿主字体、也不会和宿主的 FA 冲突；若要连宿主未包含的图标也显示，仍需宿主自己的 FA。另外部分图标（如标题锚点对勾）是内联 SVG，不受字体影响，可用这一点快速判断是不是字体没加载。

## 公式为什么不渲染？

`math` 关闭、`katex` 关闭、KaTeX 没加载，三者之一。`katex:false` 输出 `.math-raw` 原文；没加载 KaTeX 时输出带 `data-tex` 的占位，加载后调用 `initMath()` 仍可补渲染。

## 两个版本选哪个？

- **SSR / 静态站点（需要交互）** → `upkram-all.js` + `upkram-all.css`：服务端用它的 `renderMarkdown()` 预渲染，浏览器引入后调 `hydrateMarkdown()` 补交互。这是有交互需求的页面的唯一正确选择。
- RSS、邮件正文、搜索快照等**只要纯 HTML、不需要任何交互** → `upkram-ni.js`。它不注册交互，代码块是裸 `<pre>`、表格无包装层，测验/闪卡/标签页等控件是死的；拿它做 SSR 会得到"看起来有控件、点什么都没反应"的页面。
