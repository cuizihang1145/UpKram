# 语法（二）：容器、行内语法与编号引用

> [README](../../README.md) · [手册索引](README.md)

## 容器语法 `:::`

### 通用语法

```markdown
:::tip 标题
内容
:::
```

也可以显式闭合：

```markdown
:::tip 标题
内容
:::/tip
```

规则：

- **类型名必须是白名单里的单词，且全小写**。`:::Tip`、`:::foobar` 不会被当成容器，整行按普通文本输出。
- 修饰符 `+ - _ ~` 紧跟在类型名后，可叠加、顺序任意（`:::detail+_`）。
- 标题是修饰符之后到行尾的剩余内容，允许为空。
- 闭合有两种：裸 `:::`，或 `:::/类型名`。后者必须与**栈顶**类型一致才生效；名字写错时它被当作正文，容器继续往下找闭合。
- 容器可嵌套；扫描器用类型栈配对，同类型嵌套也能正确闭合。
- 代码围栏（` ``` ` / `~~~`）内的 `:::` 不参与容器解析，围栏本身也不会被容器截断。
- **未闭合**：扫到文件末尾自动收尾，内容照常渲染；`validate()` 产生 `unclosed` 警告。加 `~` 修饰符可同时抑制警告和 `data-unclosed`。
- **`containers:false` 会让容器连同内容一起消失**（[`collage`](#布局与交互) 例外，它退化为展开的普通图片）。这不是"去掉装饰、保留正文"；若需要只去外壳、保留正文，再加 `stripContainerChrome:true`（默认关）。
- `chat`、`scr` 另有独立开关，关掉时对应容器同样输出空。

### 修饰符

修饰符紧跟在类型名后，可以叠加（`:::detail+_`）。**全部可选**——不写修饰符就是该容器的基础形态，下文示例里带 `+` / `-` / `_` 是为了演示那个效果，**不是必填**；基础写法另在对应条目给出。写在不认它的容器上会被忽略、不报错。

| 修饰符 | 认它的容器                      | 写了的效果                                    | 不写时的默认行为                    |
| --- | -------------------------- | ---------------------------------------- | ---------------------------- |
| `+` | 任意 callout（`tip`/`warn`/…） | 输出 `<details open>`，默认展开                | 普通标注框（`<div>`，不是 `<details>`） |
| `+` | `detail`                   | 默认展开                                    | 默认折叠（`<details>` 无 `open`）     |
| `+` | `mcq`                      | 展示模式，且自动带上 `open`（见 [`mcq`](#测验与卡片)） | 普通作答模式                       |
| `+` | `tabs`                     | 果冻指示器动画（`.jelly-tabs`）                 | 普通标签页，无动画                    |
| `+` | `pbar`                     | 显示文字（`72/100(72%)`，只给 `pct` 时是 `72%`）  | 只画进度条，不显示文字                  |
| `+` | `timeline`                 | 条目编号                                    | 不编号                           |
| `+` | `vote`                     | 未写 `all` 时底部显示票数合计                     | 不显示合计                         |
| `-` | 任意 callout                 | 输出闭合的 `<details>`                       | 同上行默认                        |
| `-` | `detail`                   | 加 `data-collapsed="true"`                 | 默认折叠                          |
| `_` | `detail`                   | 悬停展开（`.md-detail-hover` + `data-hover="1"`） | 点击展开                          |
| `~` | 所有容器                       | 静默：不报未闭合、不写 `data-unclosed`，可与其他修饰符叠加 | 未闭合时给 `data-unclosed` 并报警告      |

同一个容器既写 `+` 又写 `-` 时，后者按代码里的判断顺序生效（callout 是 `+` 优先，`detail` 是 `open` 与 `data-collapsed` 两个独立字段，由 CSS 与初始化共同决定）。

### 提示与标注

```markdown
:::tip 可选标题
正文
:::
```

输出：

```html
<div class="md-callout md-callout-tip" data-callout="tip">
  <div class="md-callout-head"><i class="fas fa-lightbulb"></i>标题</div>
  <div class="md-callout-body">…</div>
</div>
```

有标题时头部显示"图标 + 标题"；**没有标题时才显示默认标签**（如 `TIP`）。`+`/`-` 改为 `<details>`。

| 类型                                           | 图标                        | 默认标签                                    | class                 |
| -------------------------------------------- | ------------------------- | --------------------------------------- | --------------------- |
| `tip` / `hint` / `important`                 | `fa-lightbulb`            | TIP / HINT / IMPORTANT                  | `md-callout-tip`      |
| `info`                                       | `fa-circle-info`          | INFO                                    | `md-callout-info`     |
| `warn` / `warning` / `caution` / `attention` | `fa-triangle-exclamation` | WARNING / WARNING / CAUTION / ATTENTION | `md-callout-warn`     |
| `danger` / `error`                           | `fa-circle-exclamation`   | DANGER / ERROR                          | `md-callout-danger`   |
| `ask` / `question` / `help` / `faq`          | `fa-circle-question`      | QUESTION / QUESTION / HELP / FAQ        | `md-callout-ask`      |
| `ok` / `success` / `check` / `done`          | `fa-circle-check`         | OK / SUCCESS / CHECK / DONE             | `md-callout-ok`       |
| `note`                                       | `fa-pencil`               | NOTE                                    | `md-callout-note`     |
| `abstract` / `summary` / `tldr`              | `fa-clipboard-list`       | ABSTRACT / SUMMARY / TL;DR              | `md-callout-abstract` |
| `todo`                                       | `fa-square-check`         | TODO                                    | `md-callout-todo`     |
| `failure` / `fail` / `missing`               | `fa-xmark`                | FAILURE / FAIL / MISSING                | `md-callout-failure`  |
| `bug`                                        | `fa-bug`                  | BUG                                     | `md-callout-bug`      |
| `example`                                    | `fa-list`                 | EXAMPLE                                 | `md-callout-example`  |
| `quote` / `cite`                             | `fa-quote-left`           | QUOTE / CITE                            | `md-callout-quote`    |

标题支持 `icon=`、`color=` 与引号包裹文本：

```markdown
:::warn color=#e74c6f icon=fa-triangle-exclamation "自定义标题"
正文
:::
```

引用块标注是同一套映射：

```markdown
> [!NOTE]
> 这是一条注释。
```

**同名陷阱：`::note` 不是 `:::note` 的行内版。** `:::note` 是上面这张表里的标注框（`.md-callout-note`，整块、带图标和标题）；`::note[标签]{提示}::` 是行内的小标签 + 悬浮气泡（`.md-note` + `data-tip`），既不占一块、也没有图标。两者只是名字撞了，参数、DOM、开关都不通用——`::note` 受 `tip` 控制，`:::note` 受 `containers` 控制。

### 布局与交互

**`detail` 折叠块**

基础写法（不带修饰符）——默认折叠，点击展开：

```markdown
:::detail 可选标题
内容
:::
```

修饰符都是可选的，按需叠加：

```markdown
:::detail+ 默认展开
内容
:::

:::detail- 默认折叠
内容
:::

:::detail_ 悬停展开
内容
:::
```

输出 `<details class="md-detail">` + `<summary>` + `.md-detail-body`。`+` 加 `open`；`-` 加 `data-collapsed="true"`；`_` 额外加 `.md-detail-hover` 与 `data-hover="1"`。标题可省略，`:::detail` 单独一行也合法。

**`link` 链接卡片**

```markdown
:::link big
url: https://example.com
website: Example
content: 站点描述
author: 作者
img: https://example.com/cover.png
:::
```

有 `url` 时输出 `<a class="md-link big">`，否则退化为展开内容。

**`tabs` / `tab` 标签页**

基础写法（`+` 可省略）：

```markdown
:::tabs
:::tab 第一个
内容 A
:::
:::tab 第二个
内容 B
:::
:::
```

输出 `.md-tabs` + `.md-tabs-nav` 按钮 + `.md-tabs-panel`。`+` 是**可选**修饰符，只用来开启果冻指示器动画（`.jelly-tabs`）；不写时标签页照常工作，只是没有那个动画。

**`grid` / `cell` 网格**

```markdown
:::grid 3
:::cell
单元 1
:::
:::cell
单元 2
:::
:::cell
单元 3
:::
:::
```

参数是列数，默认 `2`，写入 `data-cols`。**声明的列数必须与 `:::cell` 个数一致**：写 `:::grid 3` 却只给 2 个 `:::cell`，第三格会空着——CSS Grid 不会自动收缩，视觉上就是一个空框。少一个 cell 就少写一列，或者补一个 cell。

CSS 只为 `data-cols="1"`–`"4"` 写了规则，`:::grid 5` 及更大值会退回 `auto-fit minmax(200px, 1fr)` 的自动布局，`data-cols` 仍会输出但不起作用。

**`compare` / `col` 对比**

```markdown
:::compare
:::col 方案 A red
内容 A
:::
:::col 方案 B blue
内容 B
:::
:::
```

`col` 标题最后一个 token 若可解析为颜色，就作为该列主色并写入 `--c`。

**`row` / `left` / `right` 分栏**

```markdown
:::row 3:7 reverse
:::left
左栏
:::
:::right
右栏
:::
:::
```

`N:M` 写入 `data-split="N-M"`；`reverse` / `right` 写入 `data-reverse="1"`。

`:::left` 与 `:::right` 是 `:::row` 的**子块**，只有出现在 `:::row` 里才有分栏语义。顶层单独写 `:::left` 只是把内容原样摊平（等价于没有这层容器），不会产生空盒子或居中/右对齐效果——这是刻意的，避免误用后出现半屏空白。

**`center` / `right` 独立对齐**

```markdown
:::center
居中内容
:::

:::right
右对齐内容
:::
```

顶层 `:::right` 输出 `.md-align-right`；在 `:::row` 内则作为右栏。

**行内写法**：`::center 文本::`、`::right 文本::`，空格式，输出 `<span class="md-align-center">` / `<span class="md-align-right">`。块级与行内只差容器层级和内容范围：

| 维度   | 块级 `:::center`   | 行内 `::center 文本::` |
| ---- | ---------------- | ------------------ |
| 元素   | `<div>`          | `<span>`           |
| 能装什么 | 段落、列表、代码块等任意块级内容 | 只能装行内内容（强调、代码、链接）  |
| 适用   | 整段/整块居中          | 一句话里的几个字居中         |

`:::left` **没有**行内版本：`::left` 不在行内语法表里，写了会原样输出。`::right` 是右对齐，不是 `:::row` 的右栏，两者同名不同义。

**`box` 装饰框**

```markdown
:::box round tl=NEW br=beta
内容
:::
```

`:::box` 的形状是**裸词**，不是 `shape=`：只能写 `:::box round` 或 `:::box square`，大小写不敏感。写成 `:::box {round}` **不生效**——花括号不会被剥掉，输出里没有 `data-shape`。四角标 `tl` / `tr` / `bl` / `br` 的值是**角标文字**（不是颜色），分别渲染到左上、右上、左下、右下。

**`style` 块级样式**

```markdown
:::style {size=18 color=#333 bg=#f5f5f5 padding=12 radius=8}
内容
:::
```

参数必须放在 `{}` 里，写法是 `键=值`；`italic` 这类无值开关直接写键名。**非法值静默丢弃**（这一条属性不生效，其余照常）：

| 键                                                                         | 取值                                                                                |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `size` / `width` / `height` / `padding` / `margin` / `radius` / `spacing` | 长度，带单位（`18px` / `1.2em` / `50%`）或纯数字                                              |
| `color` / `bg`                                                            | 颜色名或 hex                                                                          |
| `weight`                                                                  | `bold` / `normal` / `bolder` / `lighter`，或 `100`–`900`                            |
| `italic`                                                                  | 裸标记，出现即斜体                                                                         |
| `align`                                                                   | `left` / `center` / `right` / `justify`                                           |
| `opacity`                                                                 | `0`–`1` 的小数，或 `0%`–`100%`                                                         |
| `line`                                                                    | 无单位数字（行高倍数）                                                                       |
| `border`                                                                  | 三段式：宽度 + `solid/dashed/dotted/double` + 颜色，**整值要加双引号**（`border="1px solid #333"`） |

值里**带空格就必须用双引号包住**：`{border=1px solid #333}` 会被按空白切成三块（`border=1px` 是非法宽度被丢弃，`solid`、`red` 变成两个无名开关），最终整条 `border` 不生效、输出 `style=""`。写成 `{border="1px solid #333"}` 才对。引号只认 ASCII 双引号，单引号不行。

**行内写法**：`::style[文本]{size=18 color=red}::`。属性键、取值、非法值丢弃规则与块级完全一样，`border` 同样要加引号；区别只有三点：输出 `<span style="…">` 而不是 `<div class="md-style-block">`、只能包行内内容、不能当容器继续嵌套块。

**`btnimg` 图片按钮组**

```markdown
:::btnimg {align=center gap=12 stack}
截图1|img1.png|https://example.com|120
截图2|img2.png|https://example.org
:::
```

| 参数      | 取值                          | 默认     |
| ------- | --------------------------- | ------ |
| `align` | `left` / `center` / `right` | `left` |
| `gap`   | 间距（px 数字）                   | `12`   |
| `stack` | 裸标记，出现即纵向排列                 | 横向     |

每行是 `alt | 图片 | 链接 | 高度` 四段：只有图片地址必填；`高度`是 px 数字，写了就按高度缩放、宽度自适应。链接经安全协议校验，不安全时退化成 `#`；没有图片地址的行直接跳过。

**行内写法**：`::btnimg[替代文字](图片地址)(链接)::`，只生成**单个**图片按钮（`.md-btn-img`），方括号是 `alt`，两个圆括号依次是图片和链接。**链接必填**，少一个括号整条语法就不成立：`::btnimg` 这几个字会原样留在正文里，`(img.png)` 还可能被当成裸链接渲染成 `<a>`。可追加 `{height=40}` 或 `{width=120}`：只给一个时另一维自适应，两个都给会写出四条声明（`height:40px;width:auto;width:120px;height:auto`），后两条把前两条覆盖掉，等于白写。块级的 `align` / `gap` / `stack` 在行内版**不存在**——要排列成组只能用块级。

**`game` 游戏卡片**

```markdown
:::game 游戏名
cover: cover.png
desc: 简介
time: 10 分钟
rate: 92
url: https://example.com
:::
```

`rate` 按 ≥90 / ≥70 / ≥40 分色。

**`say` 语录**

```markdown
:::say 作者
说点什么
:::
```

输出 `.md-say` + `.md-say-text` + `.md-say-author`。

**`swipe` 滑动卡片**

```markdown
:::swipe
![A](1.png)
![B](2.png)
![C](3.png)
:::
```

只提取图片行；完整版绑定拖拽、圆点、左右键。

**`blur` 模糊块**

```markdown
:::blur
点击后显示
:::
```

输出 `.md-blur`；点击揭示，点击别处收回，同一时间只显示一个。

**行内写法**：`::blur[文本]::`，注意是**方括号**——`::blur 文本::` 不认，会原样输出。行内版包一层 `<span class="md-blur">`，块级是 `<div>` 且能装多段。开关归属也不同：行内版属于动态效果，受 `decorations` 控制（`decorations:false` 时退化成原文）；块级版只看 `containers`，`decorations:false` 照样渲染。

**`hei` 遮挡块**

```markdown
:::hei
点击显示
:::
```

文字被同色黑条遮住（类似“打码”），点击显示；同样一次只显示一个。

**行内写法**：`::hei 文本::` 或 `::hei[文本]::`，**空格式与方括号式都支持**，输出同一个 `.md-hei.is-hidden`，共用“点一个收另一个”的全局行为，差异只有两处：块级把内部换行压成空格（多行会变一行），而且块级**不再套 `<p>`**（直接输出 `<span>`），行内版则正常待在段落里。

**`scr` 刮刮卡**

```markdown
:::scr gold "刮开看看" ratio=0.65
隐藏内容
:::
```

输出 `.md-scratch`，带 `data-color` / `data-tip` / `data-ratio`。需要 `scr` 开启。

涂层颜色只认六个名字：`gold`（默认）/ `silver` / `purple` / `red` / `green` / `dark`，或任意 hex（此时墨色固定白）。写别的词不会报错，会静默回落到 `gold`。

**`collage` 图片拼贴**

```markdown
:::collage
![A](1.png)
![B](2.png)
:::
```

≤4 张按数量布局，否则 `multi`；`containers:false` 时退化为普通图片。

### 聊天

```markdown
:::chat 群聊
:::users
张三: color=#e74c6f avatar=a.png
李四
:::

:::msg 张三 left 10:30
你好
:::

:::msg 李四 right 10:31 id=m1 "已读"
在
:::

:::sys join icon=fa-user-plus color=green
李四加入了群聊
:::
:::
```

| 类型      | 说明                                                                                     |
| ------- | -------------------------------------------------------------------------------------- |
| `chat`  | 外层容器，额外需要 `chat`                                                                       |
| `users` | 定义用户，不输出可见内容                                                                           |
| `msg`   | 消息气泡：作者、方向、时间、`id`、状态文字                                                                |
| `sys`   | 系统消息：`default/join/leave/kick/warn/poke/gift/ban/mute/top/music/like/fire/time/notify` |

`:::msg` 后面的 token 按顺序解析，**第一个一定是用户名**，剩下的：

| 写法                                | 含义                                  |
| --------------------------------- | ----------------------------------- |
| `left` / `right`                  | 气泡方向，默认 `left`；**加引号就不算方向**，会被当状态文字 |
| `10:30` / `10:30:00`              | 时间                                  |
| `2026-01-01` / `2026-01-01 10:30` | 日期或日期时间，同样写进时间位                     |
| `id=m1`                           | 消息 id，用于引用；加引号不识别                   |
| `avatar=no` / `avatar=n` / `avatar=yes` / `avatar=y` | 本条消息隐藏 / 恢复显示头像；大小写不敏感            |
| `name=no` / `name=n` / `name=yes` / `name=y` | 本条消息隐藏 / 恢复显示名字；大小写不敏感          |
| `"已读"` / `'已读'`                   | 引号包裹的 token 一律当**状态文字**，多个用空格连起来；`"avatar=no"`、`"name=no"` 不会生效 |

`avatar=` 与 `name=` 是两级开关：`:::users` 里写的是用户级默认，`:::msg` 里写的是本条覆盖值；未写时继承用户表，`no`/`n` 强制隐藏，`yes`/`y` 强制显示，同选项多次出现以最后一个为准。头像和名字互相独立；`avatar` 其他值在用户表里仍按头像 URL 处理，`name` 只认这四个布尔值。隐藏头像时整个 `.chat-avatar` 节点不输出，消息根节点带 `.chat-msg-noavatar` 且内容区占满（不留空槽）；隐藏名字时不输出 `.chat-name`，根节点带 `.chat-msg-noname`，若同时没有时间则不输出 `.chat-meta`。内部身份不变：`data-author`、引用目标、红包 `giver` 仍用原用户名。

`:::sys` 的 token：第一个能匹配上表类型名的当类型（`default` 显式写出来不算切换），`icon=` 覆盖图标，`color=` 覆盖颜色，其余 token 拼成消息正文。

`:::users` 每行 `名字: color=… avatar=… name=…`，定义后同一 `:::chat` 内的 `msg` 可以直接引用；`avatar` 缺失时用名字首字生成色块，`avatar=no/n` 则完全不显示头像（`yes/y` 恢复），`name=no/n` 让该用户所有消息默认不显示名字（`yes/y` 恢复）；用户表里 `avatar=` 其他值仍是头像 URL。引用块 `.chat-quote` 的名字跟随被引用用户或原消息的 `name=no` 隐藏，但引用正文和红包 giver 不受影响。

聊天内还支持四种**消息部件**，参数一律 `k=v`：

| 写法                                                        | 参数                                           |
| --------------------------------------------------------- | -------------------------------------------- |
| `:::img url=a.png alt=图片`                                 | 图片消息；`url` 必填，`alt` 可选                       |
| `:::redpacket blessing=恭喜发财 amount=88 winners=3 giver=张三` | 红包；`blessing` 缺省为「恭喜发财，大吉大利」，`winners` 是可领人数 |
| `:::transfer amount=100 note=谢谢老板`                        | 转账                                           |
| `:::card name=张三 avatar=a.png desc=产品经理`                  | 个人名片                                         |

这些部件虽然只写一行参数，但**仍然是容器**：容器扫描器会把 `:::img` / `:::redpacket` / `:::transfer` / `:::card` 压进类型栈。只写一行不补 `:::`，栈就少弹一层，外层的 `:::msg` / `:::chat` 会被判定为未闭合，输出带 `data-unclosed="true"`，`validate()` 也会报 `unclosed`。正确写法是每个部件后面跟一行 `:::`：

```markdown
:::chat
:::msg 张三
:::img url=a.png alt=图片
:::
:::
:::
```

`:::quote` 同理，而且它还要包住被引用的正文，闭合层级更深一层。

引用某条消息要写在**某条 `:::msg` 的正文里**（作为这条消息的一部分），写成 `:::quote 用户名 id=m1` 再跟被引用内容，最后照常 `:::` 收尾；`id` 对应前面 `:::msg` 里写的 `id=`。直接挂在 `:::chat` 下面不会被解析。`poke` 类型会触发抖动效果。

### 测验与卡片

**`mcq` 选择题**

基础写法（`+` 与所有字段都可省略，只有选项行必需）：

```markdown
:::mcq
title: 下面哪个是正确答案？
* A. 正确
- B. 错误
:::
```

完整写法（下面逐项说明每个可选部分）：

```markdown
:::mcq+ 第 1 题 · 单选
title: 下面哪个是正确答案？
hint: 想想看
open:
sel: A
* A. 正确
- B. 错误
^: 所有选项共用的解析
:::
```

`+` 是可选的展示模式修饰符，正文各字段也全部可选。正文里的字段都是「键: 值」一行，顺序任意但必须顶格：

| 字段       | 作用                                    | 可选值                                                                            |
| -------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| `title:` | 题干                                    | 任意行内 Markdown                                                                  |
| `hint:`  | 提示条                                   | 任意行内 Markdown                                                                  |
| `open:`  | 是否显示「我也要选 / 查看已选答案」切换按钮                 | 省略值或 `true` / `yes` / `1` / `on` 为开；其余任何值（包括 `false` / `no` / `0` / `off`）一律为关 |
| `sel:`   | 作者的选择，半角逗号 / 全角逗号 / 空格 / 顿号分隔的 marker | 选项 marker，如 `A, C`                                                             |
| `^:`     | 统一解析，所有选项共用                           | 任意行内 Markdown                                                                  |
| `*^:`    | 只给**正确项**的解析                          | 同上                                                                             |
| `-^:`    | 只给**错误项**的解析                          | 同上                                                                             |
| `^A:`    | 只给 marker 为 `A` 的选项的解析                | 同上，优先级最高                                                                       |

选项行必须以 `- ` 或 `* ` 开头（一个空格），`-` 是错误项、`*` 是正确项：

```markdown
- A. 错误选项
* B. 正确选项
```

也兼容任务列表式写法：`- [x] B. 正确选项` 等价于 `* B. 正确选项`，`- [ ] A. 错误选项` 等价于 `- A. 错误选项`。两种写法可以混用，但**推荐用 `*`/`-`**——它和 `sel:` 的 marker 一眼就能对上。

marker 取行首到第一个空格之前的内容，末尾的 `. 。 ． 、 ) ） ] 】` 会被剥掉，所以 `A.` 和 `A` 是同一个 marker。正确项超过 1 个时自动变多选：选项可勾选多个，操作区出现「提交答案」。

**`+` 和 `open` 是两件事**

- `+`：展示模式。卡片左边框高亮、标签改成描边样式，并且**默认锁定在作者视图**——点选项不会作答，必须先点「我也要选」切到作答。
- `open`：决定「我也要选 / 查看已选答案」这个**切换按钮存不存在**。`open` 只在展示模式 `:::mcq+` 下生效（普通 `:::mcq` 本来就开放作答，没有切换按钮）；不写 `open` 时按钮是 `display:none`，只能看当前视图，没法切。
- `:::mcq+` 会自动带上 `open`（否则展示模式连切回作答的入口都没有）。要展示但完全锁死，写 `:::mcq+` 并在正文加一行 `open: false`。

**`sel` 是作者的答案**

`sel: A, C` 表示作者选了 A 和 C。「查看已选答案」视图下每个选项会被标成选对（绿）、选错（红）或漏选（虚线圈），底部显示「选择了 A、C」并附 `答对了 / 回答不完整 / 答错了` 徽章。不写 `sel` 时显示「未作答」。

**三种作答流程**

| 写法             | 初始状态        | 读者能做什么               |
| -------------- | ----------- | -------------------- |
| `:::mcq`       | 直接作答        | 单选点一下就判；多选勾选后点「提交答案」 |
| `:::mcq+`      | 作者答案视图      | 先点「我也要选」才能作答，再点「查看已选答案」回到作者视图 |

判定后卡片锁定；右下角的重置按钮清空选择，可以重来。

**`saq` 简答题**

```markdown
:::saq 第 2 题 · 简答
title: 什么是幂等性？
hint: 从 HTTP 方法的角度想
answer: 同一请求执行多次，效果与执行一次相同。
explain: 幂等关注的是**副作用**，不是返回值。
```

| 字段         | 作用   | 说明            |
| ---------- | ---- | ------------- |
| `title:`   | 题干   |               |
| `hint:`    | 提示   |               |
| `answer:`  | 参考答案 | 可多行，直到下一个字段出现 |
| `explain:` | 解析   | 同上，可多行        |

容器标题行（`:::saq 第 2 题`）是右上角的小字副标题，不是题干。答案与解析默认遮罩，点击才揭示。

**`vote` 投票**

基础写法（`+`、票数、`mark` 都可选，只有选项名称必需）：

```markdown
:::vote 你更喜欢哪个？
- 方案 A
- 方案 B
:::
```

带票数与可选的 `+`：

```markdown
:::vote+ 你更喜欢哪个？
- 方案 A|40|mark
- 方案 B|35
- 方案 C
:::
```

`+` 只在未写 `all` 时让底部显示票数合计，不写则不显示。每行是 `名称 | 票数 | mark` 三段，行首的 `- ` / `* ` / `+ ` 列表符号会被剥掉：

- **票数**必须是纯数字；不是数字或省略时，该选项按「没有票数」处理，不画条形。
- **`mark`** 必须是最后一段，不区分大小写，标记为当前选中项。
- 条形宽度按**有票选项的票数之和**归一化，不是按 `all`。
- `all=` 写在标题行：有值时底部原样显示这个数字；没写 `all` 时，`+` 让底部显示票数合计。
- 所有选项都没票数时，整张卡退化成纯选项列表。

**`flashcard` / `flashcards`**

```markdown
:::flashcard flip=y
正面: 问题
背面: 答案
:::
```

字段名是**任意**的（`正面` / `背面` / `Front` / `Q` 都行），只要符合 `标签: 内容`，标签 1–12 个字符且不含空格和冒号。渲染时**只取前两个字段**：第一个当正面，第二个当背面，第三个及以后直接丢弃。字段内容可以多行，续行会累积到上一个标签。

`flip=` 决定翻转轴：`flip=y` 是垂直翻转，其他任何值（或省略）都是默认的水平翻转 `x`。

```markdown
:::flashcards flip=y shuffle=0
正面: 第一题
背面: 答案一

正面: 第二题
背面: 答案二
:::
```

`flashcards` 用**空行**把卡片分组，每组两个字段。`shuffle=0` 关闭洗牌；省略时带洗牌按钮。卡堆支持拖拽、圆点跳转、`←` / `→` 切换、`Enter` 翻转。

**`kanban` / `task`**

```markdown
:::kanban cols=3
:::col 待办 color=red
- 任务 A @张三
:::
:::col 进行中 color=blue
- 任务 B #feat
:::
:::col 完成 color=green
:::task 已完成任务
富文本卡片内容
:::
:::
:::
```

列头是自由文本；`color=` 原样写进 `--col-color`，**不查别名表也不校验**：`red` / `green` / `orange` / `yellow` / `blue` / `purple` / `pink` / `cyan` / `gray`（`grey` 同义）靠 CSS 自己认得，取到的是 CSS 标准色而非本解析器的主题色；要主题色或精确色请写 hex。写 `zzz` 不会报错，只是那一路 CSS 无效、列头没有着色。列名含 `完成` / `done` / `finished` 时不写 `color` 也会按完成列着色。`@名字` 渲染为提及；`#标签` 按 `high/mid/low/bug/feat/doc/fix` 着色。

`cols=` 是列数，**不写时不是固定 3 列**，而是 CSS 的 `auto-fit minmax(200px, 1fr)` 自动铺；写了才写进 `data-cols`，CSS 有 1–5 的规则，6 以上退回自动布局。和 `:::grid` 一样，**声明几列就要给几个 `:::col`**，否则会留出空列。

`:::task` 是 `:::col` 的子块。写在 `:::kanban` 外面时它退化成普通段落，卡片样式不会出现。

### 数据与图表

**`pbar` 进度条**

基础写法（只有 `pct` 必填，`+` 与其余字段都可选）：

```markdown
:::pbar
pct: 72
:::
```

完整写法：

```markdown
:::pbar+ 完成度
pct: 72
max: 100
color: #6b5acf
:::
```

`+` 只控制是否显示右侧文字，不写时进度条照常渲染。字段说明：

| 字段         | 必填 | 取值                                                                                                                                                                 |
| ---------- | -- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pct`      | 是  | 0 ≤ pct ≤ max 的数字；缺失、非数字或越界时整块不输出                                                                                                                                  |
| `max`      | 否  | 默认 `100`，必须 > 0；`+` 模式下写了 `max` 显示 `72/100(72%)`，不写只显示 `72%`                                                                                                       |
| `color`    | 否  | 只做**语法检查**，不查别名表：`#rgb`/`#rrggbb`/`#rrggbbaa` 或 3–20 个纯字母原样写入 `background`，其余（如 `rgb(…)`）整条丢弃、回落到 `#6b5acf`。所以 `purple` 得到的是 CSS 的紫色，不是主题紫 `#6b5acf`——要主题色请直接写 hex |
| `segments` | 否  | `百分比=颜色` 逗号分隔，见下                                                                                                                                                   |

堆叠模式：

```markdown
:::pbar 分布
segments: 40=#e74c6f,35=#6b5acf,25=#10b981
:::
```

`segments` 中每段是 `数值=颜色`，数值会自动归一化成 100%（上面 40/35/25 正好是 40%/35%/25%，写 `4,3.5,2.5` 效果一样）；颜色走**别名表 + hex**（`purple` 会解析成 `#6b5acf`），省略或无法解析时统一用主题紫。数值不是正数或段全非法时整块不输出。容器标题是进度条上方的说明文字。

`+` 让进度条右侧显示文字：给了 `max` 是 `72/100(72%)`，只给 `pct` 是 `72%`。

**`tree` 文件树**

```markdown
:::tree
src/index.js|12KB|2026-01-01|https://example.com
src/utils/helper.js|4KB
README.md|8KB|2026-01-02
// 这一行是注释，不渲染
:::
```

每行是 `路径 | 大小 | 日期 | 链接`，后三项可省：

- **目录由路径前缀推导**：被其他路径当作前缀的路径自动成为文件夹，只有叶子节点显示大小、日期、链接。
- 层级由 `/` 切分，不需要缩进；空行和 `//` 开头的行忽略。
- 同一路径重复出现时以后出现的为准；子节点按名称排序，**同一层里文件排在文件夹前面**。
- 链接必须是安全协议，否则退化成纯文本。

**`timeline` 时间线**

基础写法（`+` 与 `rainbow` 都可省略）：

```markdown
:::timeline
2026-01|开始|项目启动
2026-02|开发|核心完成|#e74c6f
:::
```

带可选修饰的写法：`:::timeline+ rainbow`——`+` 开启条目编号，`rainbow` 启用彩虹配色，二者独立、按需取用。

行格式是 `日期 | 标题 | 描述 | 颜色`，至少要有日期和标题两段：

- **最后一段**如果能被解析成颜色，就当作这条的颜色；解析不了就并回描述（所以描述里可以继续用 `|`）。
- 颜色取 `red` / `green` / `orange` / `yellow` / `blue` / `purple` / `pink` / `cyan` / `gray`（`grey` 同义）或任意 hex。
- 标题行写 `rainbow` 时按彩虹色自动分配，单条颜色优先级更高。
- `+` 开启编号。

**`chartbar` 柱状图**

```markdown
:::chartbar 月度数据
一月: 120
二月: 200
三月: 80
:::
```

普通模式每行 `标签: 数值`。数值可以带货币符号、千分位、中文大数单位或英文缩写，解析时会剥掉：

- 中文：`千 万 亿 兆 京 垓 秭 穰 沟 涧 正 载 极 恒河沙 阿僧祇 那由他 不可思议 无量大数 古戈尔`
- 英文：`k m b t q qi s sp o n d g p e z y`
- 前缀：`$ ¥ € £ ￥` 与 `,` 分隔符

堆叠模式：

```markdown
:::chartbar stack=yes 分布
A: 前端=40 后端=60
B: 前端=30 后端=70
:::
```

`stack=yes` 必须写在**标题最前面**，它后面的文字才是图表标题。堆叠模式下每行 `标签: 名称=数值 名称=数值`，段名相同的会自动对齐到同一色。

**`chartline` 折线图**

```markdown
:::chartline 趋势
lines: dashed,solid
| 月份 | A | B |
| --- | --- | --- |
| 1月 | 10 | 20 |
| 2月 | 30 | 15 |
:::
```

- `lines:` 按系列顺序指定线型，逗号分隔。**只有 `dashed` 会画成虚线**，其他任何值（含 `solid`）都是实线；系列多于线型时循环取用。
- 表格第一行是表头（第一个单元格是 X 轴标签名），第二行若是 `---` 分隔行会被跳过，其余每行一个数据点。  
- 至少要**两行带 `|`** 的内容，少于两行时整块不输出（`type:'fragment'`）。注意「表头 + `---` 分隔行」已经算两行，所以只写表头不写数据时不会消失，而是画出一张没有曲线的空坐标系。
- 系列颜色按 8 色循环，取 `--clc-1` … `--clc-8`。

**`dl` 下载卡**

```markdown
:::dl 示例.zip
url: https://example.com/a.zip
size: 12MB
date: 2026-01-01
icon: file
sha256: abcdef…
:::
```

- 标题行是文件名；不写标题时，正文里第一个不带冒号的行也当文件名。
- 字段：`url`（下载地址，缺失时退化为普通块）、`size`、`date`、`icon`。
- 校验和键：`sha256` / `sha512` / `sha384` / `sha1` / `md5` / `crc32` / `xxh3` / `blake3` / `blake2b`，键名里的 `-` / `_` 会被忽略（`sha-256` 等价 `sha256`）。值必须是**对应长度的十六进制**，否则 `validate()` 报 `dl-hash-invalid`。

**`ghr` GitHub 仓库卡**

```markdown
:::ghr
owner/repo
底部说明文字
:::
```

完整版输出加载占位（`.ghr-loading`），浏览器端在进入视口 200px 内时请求 `api.github.com/repos/<repo>`，带 5 分钟 sessionStorage / 24 小时 localStorage 缓存，失败时退化为静态卡片。无交互版直接输出静态卡片 `<a class="md-ghr md-ghr-static">`，描述是占位的「GitHub 仓库」，不会请求网络。

**`fig` / `tbl` / `eq` 编号块**

```markdown
:::fig 系统架构图
![架构](arch.png)
:::

:::tbl 数据统计
| A | B |
| --- | --- |
| 1 | 2 |
:::

:::eq 质能方程
E=mc^2
:::
```

分别生成 `id="fig-N"` / `tbl-N` / `eq-N`，可用 `::ref[fig:系统架构图]::` 引用。

**`bg` 背景装饰**

```markdown
:::bg 背景文字 opacity=0.3 scale=2 blur=4 rotate=15 color=#6b5acf
前景内容
:::
```

范围：`opacity` 0–1、`scale` 0.1–20、`blur` 0–40px、`rotate` ±360°，越界会被夹到边界值；背景文字最多 200 字，超出截断。

**`repeat` 是死参数**：解析器认它（不会当成背景文字），但渲染器没有为它输出任何属性或 class，CSS 里也没有对应规则——写了等于没写。想平铺请自己用 CSS 处理 `.md-bg-layer`。

### 条件、配置与元信息

**`cfg`**：见[文章级配置](./api.md)。

**`when` / `if` / `print` / `screen` / `ssr` / `client`**

```markdown
:::when mode=print lang=zh
只在打印且中文环境下显示
:::

:::if role=admin
管理员可见
:::
```

- `mode=print` 要求 `env.mode === 'print'`；`mode=screen` 要求不是 `print`。
- `mode=ssr` 要求渲染时 `typeof window === 'undefined'`；`mode=client` 要求相反。判定发生在**渲染时**，同一份 Markdown 在 Node 与浏览器里可能输出不同结果。
- `lang` 取 `env.lang`，没有则取 `ctx.langKey`（即宿主 `lang`）。支持前缀匹配：`zh` 匹配 `zh-CN`。
- `role` 取 `env.roles` 数组，没有则把 `env.role` 包成单元素数组；任一相等即通过。
- 其他任意键按字符串相等比较 `String(env[key])`，全小写。
- 多个条件之间是**与**关系；只要写了条件，全部满足才输出。
- `print/screen/ssr/client` 是 `when mode=…` 的语法糖，行为完全等价。

两个不直观的行为：

- **条件不满足时，块内容根本不解析**。容器里的 `:::fig`、`:::let`、未闭合标记都不会注册，也不会产生警告——被跳过的分支是"不存在"的，不是"渲染为空"。
- **`:::when` 没有写任何条件**时产生 `when-empty` 警告，但内容**照常输出**（当作无条件通过）。

**`let` / `macro` / `use`**

```markdown
:::let
name=Tom
version=1.0
:::

:::macro name=greet
你好，::var[name]::！
:::

:::use name=greet who=Tom
:::
```

块级 `use` 取参数有两处，优先级从高到低：

1. 标题行的 `key=value`（`name=greet who=Tom`）。
1. 标题为空时，把块内每行按 `key: value` 或 `key=value` 解析（`name: greet` / `who: Tom`），适合参数多到一行放不下的情况。

标题里如果有 `=` 但不是 `key=value` 形式，必须显式写 `name=宏名`。`:::use` 后面紧跟 `:::` 时按单行语法处理，不会把后续内容当成块体。

**行内写法**：`::use[宏名](key=val key2=val2)::`。方括号里是宏名（等价于块级的 `name=`），圆括号里是参数，多个参数用空白分隔；只能写一行，没法用块级那种逐行 `key: value` 的形式。宏未定义时整条语法原样输出，不吞文字、也不报错。

**`meta`**

```markdown
:::meta
title: 文档标题
author: 作者
:::
```

本身不产生可见输出，只写 `ctx.meta` 和变量 `meta.title` / `meta.author`。

写在顶层是常规用法，但**它不是硬性要求**：放进 `:::tip`、`:::grid` 这类容器里照样会被解析并写进 `ctx.meta`，也不会报错。源码里那个 `meta-in-container` 警告只在 `ctx.inContainer` 为真时触发，而该标记只在 `:::use` 的分支里置位，正常写法几乎碰不到——别指望它帮你发现"meta 写错层"。真正会被丢弃的是 `:::meta` 写进 `:::use` **块体**里的情况：`use` 的块体只按 `key: value` 取参数，不做块级解析。

### 键位与复制

```markdown
:::key
Ctrl + Shift + P
:::

:::copy
复制这段代码
:::

:::copy 可选说明标题
带标题的复制块
:::
```

`:::key` 用 `+` 分隔按键，输出 `.md-key-block`，里面每个键帽是 `.md-key big`、分隔符是 `.md-key-sep`；`:::copy` 输出 `.md-copy-block`，`data-copy` 保留内部换行。

`:::copy` 起始行后的标题**可选**：写成 `:::copy 说明文字` 时，标题作为左上角悬挂卡片 `.md-copy-note` 显示，仅作说明、**不进入 `data-copy`**——点击复制拿到的仍是纯正文；不写标题（`:::copy` 后直接换行）则没有卡片，输出与旧写法一致。上面两种写法都合法，标题不是必填。

**两件都有行内版本，类名不一样**：

- `::key Ctrl + P::` 或 `::key[Ctrl+P]::`：空格式与方括号式都支持，键帽是 `.md-key`（**没有** `big`，比块级小一号），整串嵌在句子里而不是独占一行。`+` 两侧的空格会被剥掉。别名 `::kbd`、`::kbd[…]` 等价。链式写法 `::key[Ctrl]+[Shift]+[P]::` 会输出三个键帽，中间用 `+` 分隔。
- `::copy 文本::` 或 `::copy[文本]::`：空格式与方括号式都支持，输出 `.md-copy` + 内层 `.md-copy-text`；只能复制单行。要多行、要保留换行，用块级 `:::copy`——它的 `data-copy` 是完整原文。

两者都不受 `decorations` 影响；块级版仍受 `containers` 管（`containers:false` 时连内容一起吞），行内版不受。`::copy` 的点按复制靠文档级委托，脚本加载即可用，不需要 `mountMarkdown()`；`::key` 没有交互，只是样式。

## 行内语法 `::`

### 通用机制

行内扩展语法以 `::` 开头、以配对的 `::` 收尾（`::(?!:)`，避免与 `:::` 冲突）。扫描器寻找配对的第二个 `::`，允许其中嵌套另一条合法语法。

**关键：没有统一的 `::名字[内容]::` 模板。** 方括号只是其中一种写法，源码里每个名字各走各的正则——括号类型写错，整条会当普通文本原样输出。按下面 6 类结构使用（`[主]` 指方括号里的主参数）：

| 结构 | 写法模板 | 适用名字（对应关系固定，不可互换） |
| --- | --- | --- |
| ① 空格式 | `::名字 内容::` | `lang` **只认这一种**（`::lang[js]::` 不认）；`center` / `right` / `hei` / `key` / `copy` 也支持，但另有方括号式，见② |
| ② 纯方括号式 | `::名字[内容]::` | `upper` / `lower` / `cap` / `pn` / `cmd` / `flag` / `sup` / `sub` / `circle` / `cross` / `wave` / `echo` / `vert` / `cursor` / `shadow` / `blur` / `path` / `score` / `ap` / `ref` / `var` |
| ③ 圆括号式 | `::名字(内容)::` | `qr`（方括号式 `::qr[x]::` 同样合法，二者等价） |
| ④ 方括号 + **可选**圆括号 | `::名字[主]::` 或 `::名字[主](副)::` | `dot` / `stamp` / `neon` / `marker` / `shake` / `date` / `use` / `badge`；`alt` / `goto` / `btnimg` 的圆括号**必填** |
| ⑤ 方括号 + 花括号 | `::名字[主]{副}::`，或 `::名字[主]::`（花括号可省时） | `term` 的花括号**必填**（`::term[标签]::` 不认）；`note` / `style` 的花括号可选；`badge` 同时支持④的圆括号和⑤的花括号，两者都可省 |
| ⑥ 方括号 + 正文 | `::名字[参数] 正文::` | `color`（方括号里是颜色或显示文字，后面是要着色的正文） |

补充：

- **两可式**：`center` / `right` / `hei` / `key` / `copy` 空格式（`::hei 文本::`）与方括号式（`::hei[文本]::`）都支持、输出相同。`ruby` 另算——它要求圆括号注音，写成 `::ruby 漢字(かんじ)::` 或 `::ruby[漢字](かんじ)::` 均可，属性 `{pos=under}` 可选。
- 表里写"可选"的副参，省略后主参数照常生效；写"必填"的，缺了整条不成立、原样输出。具体参数含义见下面各分类表。
- 名字与括号形式是一一绑定的固定规则，不是通用解析器；这张表就是全部合法形态。

除动态效果受 `decorations` 控制外，其余行内语法没有独立开关。`term/note/criticComment` 的 `data-tip` 受 `tip` 控制。

### 同名语法的两副面孔

有一批名字**既是容器、又是行内语法**。同名不代表同义：`note` 是两个完全不同的东西，其余是同一功能的两种粒度。看代码时别只搜到一处就以为没有另一种写法。

| 名字       | 块级写法                | 行内写法                         | 关键差异                                           |
| -------- | ------------------- | ---------------------------- | ---------------------------------------------- |
| `note`   | `:::note` 标注框       | `::note[标签]{提示}::`           | **两种东西**：callout vs 行内小标签 + 气泡                 |
| `key`    | `:::key` 键帽块        | `::key Ctrl+P::` / `::key[Ctrl+P]::` | 块级键帽 `.md-key big` 且独占一行；行内 `.md-key` 小一号、嵌在句中；另有别名 `kbd` 与链式 `::key[Ctrl]+[Shift]+[P]::` |
| `copy`   | `:::copy` 复制块       | `::copy 文本::` / `::copy[文本]::` | 块级 `.md-copy-block` 保留多行且支持起始行悬挂标题；行内 `.md-copy` 只能单行 |
| `hei`    | `:::hei` 遮挡块        | `::hei 文本::` / `::hei[文本]::` | 同一个 `.md-hei`；块级压平换行且不套 `<p>`                  |
| `center` | `:::center` 居中块     | `::center 文本::` / `::center[文本]::` | `<div>` 能装段落/列表 vs `<span>` 只能装行内内容            |
| `right`  | `:::right` 右对齐块     | `::right 文本::` / `::right[文本]::` | 同上；`:::left` **没有**行内版                         |
| `style`  | `:::style {…}`      | `::style[文本]{…}::`           | 属性键与取值相同；块级多一个 `.md-style-block`，行内只写内联 style  |
| `btnimg` | `:::btnimg {…}` 按钮组 | `::btnimg[alt](img)(href)::` | 块级成组、有 `align/gap/stack`；行内只有单张                |
| `blur`   | `:::blur` 模糊块       | `::blur[文本]::`               | 行内是**方括号**；只有行内版受 `decorations` 控制             |
| `use`    | `:::use name=…`     | `::use[宏名](k=v)::`           | 块级能把参数写成多行 `key: value`，行内只能一行                 |

括号形式有三种：`hei` / `center` / `right` / `key` / `copy` 以及 `ruby` 现为**两可式**——空格式与方括号式都支持、输出相同；`blur` 是**方括号式**（写空格不认），`note` / `style` / `btnimg` / `use` 是方括号主参 + 圆括号或花括号副参。块级则一律 `:::名字` 开头、`:::` 收尾。

### 取值速查

**颜色**（`::color`、`::badge`、`::dot`、`::neon`、`::marker`、`::stamp`、`col`、`timeline`、`box`、`pbar` 共用同一套解析）

| 别名       | 值         | 别名              | 值                                |
| -------- | --------- | --------------- | -------------------------------- |
| `red`    | `#e74c6f` | `purple`        | `#6b5acf`                        |
| `green`  | `#10b981` | `pink`          | `#ec4899`                        |
| `orange` | `#d97706` | `cyan`          | `#06b6d4`                        |
| `yellow` | `#f59e0b` | `gray` / `grey` | `#8a8ab5`                        |
| `blue`   | `#4a90d9` | 任意 hex          | `#rgb` / `#rrggbb` / `#rrggbbaa` |

**只认这些别名和 hex**。写 `tomato`、`rgb(255,0,0)` 这类 CSS 原生颜色不生效，按「非法值丢弃」处理。

**`::dot` 的形状标记**

| 标记       | 字符 | 标记         | 字符 |
| -------- | -- | ---------- | -- |
| `sq`     | ■  | `sq-o`     | □  |
| `tri`    | ▲  | `tri-o`    | △  |
| `dot`    | •  | `dot-o`    | ◦  |
| `circle` | ●  | `circle-o` | ○  |
| `double` | ◎  | `double-o` | ◉  |
| `sesame` | ﹅  | `sesame-o` | ﹆  |

`::dot[内容](circle red)`：括号里按空白切分，第一个能识别的形状标记当形状，剩下的 token 当颜色。

**`::lang` 的语言名**

认 60+ 常见语言与别名：`js`/`javascript`、`ts`/`typescript`、`py`/`python`、`rb`/`ruby`、`rs`/`rust`、`md`/`markdown`、`html5`、`css3`、`vue`、`jsx`/`react`、`golang`、`node.js` 等。查表前会先转小写并去掉空格（`Node.js` → `node.js`）。没有匹配时不出图标，只显示你写的原文。

### 文本装饰

| 名称                        | 写法                                             | 输出与说明                                     |
| ------------------------- | ---------------------------------------------- | ----------------------------------------- |
| `lang`                    | `::lang js::` / `::lang+ js::`                  | 语言图标；`+` **可选**，加了额外显示语言名。只认空格，不认方括号       |
| `center`                  | `::center 文本::` / `::center[文本]::`            | `<span class="md-align-center">`          |
| `right`                   | `::right 文本::` / `::right[文本]::`              | `<span class="md-align-right">`           |
| `hei`                     | `::hei 文本::` / `::hei[文本]::`                  | `<span class="md-hei is-hidden">`，点击显示    |
| `key` / `kbd`             | `::key Ctrl+Shift+P::` / `::key[Ctrl]+[Shift]+[P]::` | `+` 分隔为 `.md-key` 与 `.md-key-sep`；`kbd` 为别名 |
| `copy`                    | `::copy 文本::` / `::copy[文本]::`                | `.md-copy` + `data-copy`                  |
| `term`                    | `::term[标签]{提示}::`                             | 术语提示，`data-tip`                           |
| `ruby`                    | `::ruby 漢字(かんじ)::` / `::ruby[漢字](かんじ)::`   | `<ruby>`；空格分隔多字注音；`{pos=under}` 紧跟在 `)` 后 |
| `pn`                      | `::pn[文本]::`                                   | `<span class="md-pn">`                    |
| `upper` / `lower` / `cap` | `::upper[文本]::`                                | 大写 / 小写 / 首字母大写                           |
| `note`                    | `::note[标签]{提示}::`                             | 注释标签，`data-tip` 可省略                       |
| `cmd` / `flag`            | `::cmd[文本]::`                                  | 终端 / 旗帜图标                                 |
| `sup` / `sub`             | `::sup[文本]::`                                  | `<sup>` / `<sub>`                         |
| `style`                   | `::style[文本]{size=18 color=red}::`             | 行内样式                                      |
| `color`                   | `::color[#e74c6f] 红色::` 或 `::color[红色](red)::` | 颜色别名或 hex                                 |
| `dot`                     | `::dot[内容](circle red)::`                      | 形状 + 颜色                                   |
| `alt`                     | `::alt[甲](乙)(丙)::`                             | 点击循环切换，选项写入 `data-options`                |
| `badge`                   | `::badge[标签](green)::`                         | 徽章，支持 `url`、`style=outline`、`dis`         |

`::ruby` 空格式与方括号式都支持，输出相同：

```markdown
::ruby 汉字(かん じ)::      → 两个字分别注音
::ruby 漢字(かんじ)::        → 一个 ruby，两个汉字共用读音
::ruby 漢字(かんじ){pos=under}::  → 注音在下方
::ruby 漢字(かんじ) {pos=over}::  → 注音在上方（属性前可有空格）
::ruby[漢字](かんじ){pos=under}:: → 方括号式等价写法
```

`pos` 接受 `under` 与 `over`，其他值会退化为默认（注音在上）并推一条 `ruby-pos-invalid` 警告。属性块紧跟在 `)` 之后，中间允许空格或制表符。

`::color` 的两种写法容易混淆：第一种括号内是颜色、方括号内是内容；第二种方括号内是颜色、后面是内容。

其余几个带属性的语法：

- **`::badge[标签](green){…}`**：默认输出 `<span>`。`{url=https://…}` 且协议安全时变成 `<a>` 并自动加外链图标；`{style=outline}` 改描边；`{size=12}` 改字号；裸 `dis` 是禁用态（`aria-disabled="true"`，且不再生成链接）。
- **`::score[4.5]+`**：**满分固定 5 星**，超过 5 按 5 算、小于 0 按 0 算，小数 ≥0.5 补一颗半星；只有后缀 `+` 才显示数字，整数不带小数点。  
- **`::alt[甲](乙)(丙)`**：方括号是初始值，每个圆括号是一个候选，点击循环切换；全部候选用 `|` 写进 `data-options`。

### 行内填空

| 名称   | 写法                                  | 输出与说明                                       |
| ---- | ----------------------------------- | ------------------------------------------- |
| `fill` | `::fill[标准答案\|别名1\|别名2]{提示}::` | 行内输入框；回车或按钮判定，答对变绿、答错变红，提交后可点小眼睛看答案 |

```markdown
::fill[北京|北京市|Beijing]{一个字，有很多胡同}::
::fill[H2O|水]{由氢和氧两种元素组成}::
```

- 方括号内用 `|` 分隔多个可接受的答案，**第一个是标准答案**（点小眼睛时显示它）。
- 花括号是提示，可选：不写就是 `::fill[答案|别名]::`，写了走 `data-tip`，复用 `term` 的提示框。
- 判定忽略大小写与首尾空白，命中任意一个别名即算正确。
- 输入框宽度按最长答案自动计算（下限约 3 个汉字，上限 220px）。
- 提交后**不论对错**都会出现小眼睛按钮；点它只在提示框里显示答案与别名，**不会覆盖**已填内容。
- 判定、提示、小眼睛只在交互版（`upkram-all.js`）生效；无交互版（`upkram-ni.js`）输出静态输入框，不做判定。
- 界面文案已接入多语言（`zh-CN` / `zh-TW` / `en` / `ja` / `ko` / `de` / `fr` / `es` / `pt-BR` / `ru`），跟随容器的 `data-lang` 或 `langKey`。

### 动态效果

全部受 `decorations` 控制。

| 名称       | 写法                      | 输出                       |
| -------- | ----------------------- | ------------------------ |
| `circle` | `::circle[文本]::`        | `.md-circle`             |
| `cross`  | `::cross[文本]::`         | `.md-cross` + 内置 SVG 删除线 |
| `stamp`  | `::stamp[文本](color)::`  | 印章                       |
| `score`  | `::score[4.5]+::`       | 星级 + 数字；数字显示靠后缀 `+`      |
| `wave`   | `::wave[文本]::`          | 波浪                       |
| `echo`   | `::echo[文本]::`          | `.md-echo` + `data-text` |
| `neon`   | `::neon[文本](color)::`   | 霓虹                       |
| `marker` | `::marker[文本](color)::` | 马克笔                      |
| `vert`   | `::vert[文本]::`          | 竖排                       |
| `cursor` | `::cursor[文本]::`        | 打字机，文字在 `data-text`      |
| `shadow` | `::shadow[文本]::`        | 阴影                       |
| `blur`   | `::blur[文本]::`          | 点击揭示                     |
| `path`   | `::path[A>B>C]::`       | 路径步骤                     |
| `shake`  | `::shake[文本](args)::`   | 抖动，参数写入 `data-args`      |

### 引用、链接、定位与变量

| 名称       | 写法                                       | 说明                                                                         |
| -------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| `ref`    | `::ref[fig:标题]::`                        | 图/表/公式交叉引用；数字或单个区间 `2-4`（**逗号列表不成立**，见下）                                   |
| `qr`     | `::qr[url]::` / `::qr(url)::`            | 调 `api.qrserver.com` 生成二维码                                                 |
| `date`   | `::date[raw]::` / `::date[raw](fixed)::` | 相对时间或固定文本                                                                  |
| `btnimg` | `::btnimg[alt](img)(href)::`             | 图片按钮，可带 `{height=40}` 或 `{width=120}`（只给一个，两个都给会互相覆盖）；href 必填，缺一个括号整条语法不成立 |
| `ap`     | `::ap[target]::`                         | 空锚点 `<span class="md-anchor" id="…">`                                      |
| `goto`   | `::goto[label](target)::`                | 页内跳转                                                                       |
| `var`    | `::var[key]::`                           | 变量替换，未定义时原样输出                                                              |
| `use`    | `::use[name](key=val)::`                 | 行内宏调用；未定义的宏名原样输出                                                           |

## 变量、宏与编号引用

UpKram 不使用 `{{…}}` 或 `${…}` 插值，变量通过 `::var[key]::` 读取。

```markdown
:::let
name=Tom
version=1.0
:::

你好，::var[name]::，当前版本 ::var[version]::。
```

`:::meta` 写入的变量以 `meta.` 为前缀：

```markdown
:::meta
title: 文档标题
:::

标题是 ::var[meta.title]::。
```

规则：

- `:::let` 行格式为 `name=value` 或 `name: value`。
- `:::meta` 键支持 `:` 与 `：`。
- 宏参数只在宏体内可见，调用结束后恢复上下文（变量、宏表、meta 都会恢复）。
- 宏展开深度上限 8，超过产生 `macro-depth` 警告并输出字面文本。
- `::var[missing]::` 未定义时原样输出字面文本。

### 编号、图表与引用

```markdown
:::fig 架构图
![架构](arch.png)
:::

:::tbl 数据表
| A | B |
| --- | --- |
| 1 | 2 |
:::

:::eq 质能方程
E=mc^2
:::

见 ::ref[fig:架构图]::、::ref[tbl:数据表]::、::ref[eq:质能方程]::。
```

规则：

- `fig/tbl/eq` 的编号按出现顺序自增。
- slug 由标题生成；重复标题只注册第一次。
- 引用目标先过 `slugify` 再匹配，所以标题要按 slug 写（大小写、空格、标点都会被归一）。
- 纯数字是最稳的写法：`::ref[fig:3]::`。
- 单个区间可以写 `::ref[fig:2-4]::`，会展开成 2、3、4，并要求区间内每个编号都存在（缺一个就整体报 `ref-missing`）。
- **逗号列表不支持**：`::ref[fig:1,3]::` 现在会**原样输出语法文本**并产生 `ref-invalid-list` 警告（`validate()` 可见），不再静默变成图 1/2/3；`1,3-5` 同理。要引用多张不连续的图，只能写多条 `::ref`。
- 找不到目标时输出带 `.md-*-missing` 的占位并产生 `ref-missing` 警告。
- 标签文本来自 i18n 的 `fig.label/tbl.label/eq.label`。
