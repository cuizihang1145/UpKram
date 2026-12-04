# UpKram 手册

> [README](../../README.md)

按主题合成 7 个文件，比按功能切成二十几个小文件好查。想按关键词找内容，用 GitHub 的 `t` 或本仓库搜索即可。

| 文档 | 内容 |
| --- | --- |
| [快速上手与构建](getting-started.md) | 浏览器 / SSR / 静态站点接入、两版差异、运行环境、渲染效果截图 |
| [API、配置与内部实现](api.md) | 全部导出函数、完整配置表、`preset`、Lint、插件、渲染器与扩展点 |
| [语法（一）：解析流程、标题、媒体与扩展](syntax-basic.md) | 渲染管线、标准 Markdown / GFM、与 CommonMark 的差异、标题、媒体、Wiki/脚注/Critic/定义列表/front matter |
| [语法（二）：容器、行内语法与编号引用](syntax-blocks.md) | 87 种 `:::` 容器、44 个 `::` 行内语法、变量与宏、图表编号与交叉引用 |
| [输出与呈现](rendering.md) | 输出结构、浏览器交互、样式与主题、国际化 |
| [安全、确定性、性能与限制](security.md) | `html` 开关、协议白名单、确定性 ID、性能实测、已知限制 |
| [常见问题](faq.md) | 换行、引号、代码块、图标、公式、锚点等速查 |

README 里保留的章节：

- [安装与可选依赖](../../README.md#安装)：直接引入、npm、CDN，以及 KaTeX / Mermaid / highlight.js 缺失时的降级行为。
- [可选依赖](../../README.md#可选依赖)：哪些能力需要外部库，缺了会怎样。
- [命令行](../../README.md#命令行)：`upkram` CLI 的全部参数。

## 约定

- 示例默认使用**源码默认配置**；要标准输出请显式写 `preset: 'commonmark'` 或 `'gfm'`，详见 [preset](api.md#一键规范模式-preset)。
- `upkram-all.js`（完整版）与 `upkram-ni.js`（无交互版）输出不同，差异见[文件与构建](getting-started.md#文件与构建)。
- 文中所有性能数字都是历史实测，不构成性能承诺。
