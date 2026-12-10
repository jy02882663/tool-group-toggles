# tool-group-toggles

[English](README.md) | **简体中文**

一个**标准 Hermes Desktop 插件包**（统一包，`kind: standalone`），在输入框的**顶部横幅位**
（`composer.top`）放一排工具组开关——位置就在输入框正上方、输入卡片内部。

插件通过 `GET /api/mcp/servers` **自动发现全部已配置 MCP server**，把每个显示成一个开关药丸。
行末有个 **⚙ 齿轮按钮**，点开一个选择面板，可以勾选哪些组要显示。选择结果存在 `localStorage`，
重启后仍然有效。首次安装时全部显示。

**不硬编码任何分组列表**——把这个包直接分享出去，对方用自己机器上的 MCP 配置就能工作。

它复用了应用自带的 `Switch` 样式，所以这些药丸和原本住在 core 源码里的那一行长得一模一样。
每个药丸的开关状态，走的也是 core 用的同一个门：

```
GET /api/mcp/servers                  → 列出已配置的 mcp server
PUT /api/mcp/servers/<name>/enabled   → 切换某个 server 的 enabled
```

后端拒绝写入时（例如被别的插件注入的 server，比如 `rea`），会优雅降级：开关先乐观翻转，
然后回滚并刷新——和原 core 组件的行为完全一致。

## 为什么做成标准包

这行东西最初是直接改 core 源码（`apps/desktop/src/.../tool-group-toggles.tsx`），
而 `hermes update` 每次都会把它覆盖掉。改成 `desktop-plugins/` 下的磁盘插件后能活下来，
但那时还只是个松散的独立 `plugin.js`。现在这个形态——**带 manifest 的标准包 + 一个 `desktop/` 半边**——
让它成为一等插件：

- `plugin.yaml` 清单（`kind: standalone`，纯桌面，**没有 Python 半边**，没有后端工具）
- Electron 的 reconcile 会把 `plugins/tool-group-toggles/desktop/` 物化到
  `desktop-plugins/tool-group-toggles/`（并打上 `.hermes-package.json` 标记，在 Plugins 页面上
  与 agent 那行配对）
- 它住在 Hermes home 的磁盘上，所以 `hermes update` 永远碰不到它

## 功能

- **自动发现** —— 不硬编码列表：你配了哪些 MCP server，就显示哪些
- **逐组开关** —— 直接在行内切换每个 server 的 on/off（乐观更新 + 失败回滚）
- **自选显示** —— ⚙ 齿轮按钮打开勾选面板，把不需要的组从行里去掉
- **选择持久化** —— 勾选结果存在 `localStorage`，重启后保留
- **零配置安装** —— clone 下来重启即可，没有构建步骤、没有 Python、没有配置文件要改

## 环境要求

| 依赖 | 为什么需要 |
|---|---|
| Hermes Desktop ≥ 0.19 | 需要 `composer.top` 贡献位 + `@hermes/plugin-sdk` |
| 一个在跑的 Hermes gateway | 数据来自 `GET /api/mcp/servers`；gateway 停了这一行会自动隐藏 |
| 至少配置了一个 MCP server | 没有 server 就没有药丸（优雅的空状态，不是报错） |

## 目录结构

```
plugins/tool-group-toggles/
├── plugin.yaml        # 标准清单
├── README.md          # 英文说明
├── README.zh-CN.md    # 中文说明（本文件）
├── LICENSE
└── desktop/
    └── plugin.js      # 渲染半边（composer.top 贡献）
```

## 选择是怎么保存的

插件在首次加载时自动发现所有 MCP server。想决定哪些出现在开关行里：

1. 点药丸行末的 **⚙ 齿轮**
2. 面板展开，列出**全部可用 server**，每个带一个勾选框
3. 勾选/取消勾选，控制哪些组出现在主行里
4. 选择**自动保存**到 `localStorage`（键名：`hermes.tool-group-toggles.visible`）

全新安装时默认全部显示。如果某个 server 后来从 MCP 配置里被删掉了，它会在下次加载时被静默过滤掉。

## 安装

一共有四种方式。**一般用 A**；其余三种是为 A 覆盖不到的情况准备的。

### A. 一条命令（推荐）

```bash
hermes plugins install jy02882663/tool-group-toggles
```

这个位置参数也接受完整 Git URL，所以下面这条等价：

```bash
hermes plugins install https://github.com/jy02882663/tool-group-toggles.git
```

常用参数：

| 参数 | 作用 |
|---|---|
| `--enable` | 装完直接启用。便携包默认装成**禁用**状态，不加这个还得再跑 `hermes plugins enable tool-group-toggles` |
| `--yes-deps` | 自己回答依赖确认。在非交互环境（CI、容器入口）里必须加，否则安装会被直接拒绝 |
| `--ref <40位sha>` | 钉死某个提交，而不是用分支头 |

**只有 A 会记录来源**：Hermes 把源 URL 和装上的 revision 写进 `plugins/.install-metadata.json`，
以后 `hermes plugins check-updates` 和 `hermes plugins update` 才能管它。

输出里这两行是**预期**的，不是报错：

```
Warning: custom (unreviewed) source — not from the Hermes catalog.
✓ Plugin tool-group-toggles enabled.
```

第一行是因为这个仓库不在 Hermes 官方插件目录里——它属于第三方来源，Hermes 如实说明。
官方目录只有 NousResearch 能进，自己发布的仓库一定会看到这句。

装完之后重启**桌面端应用**，让 Electron 做 reconcile、把 desktop 半边物化到
`desktop-plugins/tool-group-toggles/`。

### B. 桌面端的 Plugins 页面

打开 Plugins 页，把 `jy02882663/tool-group-toggles`（或完整 Git URL）填进仓库栏，安装。
统一包自带 desktop 半边，应用会在同一次安装里把它复制到 `desktop-plugins/tool-group-toggles/`。

### C. 自己 clone，再收编

想自己掌控这份 checkout、但又想要更新追踪时用这个：

```bash
git clone https://github.com/jy02882663/tool-group-toggles.git "$HERMES_HOME/plugins/tool-group-toggles"
hermes plugins adopt tool-group-toggles
```

`adopt` 会读这个 clone 的 git origin、写入来源记录，把它变成受追踪的 git 安装——
最终状态和方式 A 完全一样。

### D. 只 clone 或复制文件夹，不做别的

```bash
cd "$HERMES_HOME/plugins"   # Windows: %APPDATA%\hermes\plugins
git clone https://github.com/jy02882663/tool-group-toggles.git
# 或者：把 tool-group-toggles/ 整个文件夹手动拷到这里
```

能跑，但它是**不受追踪**的：没有来源记录，`check-updates` 和 `update` 都不会管它。
想修就补一句 `hermes plugins adopt tool-group-toggles`。

四种方式都**不需要改任何代码**——目标机器的 MCP server 会在下次启动应用时自动被发现出来。
装完重启 Hermes 让插件加载。

## 启用 / 停用

渲染半边在应用启动 / 桌面插件重扫时加载。想把整行关掉又不想删包，
可以在 Plugins / Capabilities 页面把这个包停掉
（或者删掉物化出来的 `desktop-plugins/tool-group-toggles/` 目录 + 这个包目录）。

> 注意：只有输入框的**语音 / 唤醒词**控件没法做成插件（音频管线在 Electron 主进程里，
> 没有暴露贡献位）。这一行和那两件事没关系。

## 排障

| 现象 | 原因 | 怎么修 |
|---|---|---|
| 整行看不见 | 没配 MCP server，或者 gateway 没跑 | 在 `config.yaml` 的 `mcp_servers` 里至少加一个，重启 gateway |
| 行在，但药丸状态不对 | 那个 server 是别的插件注入的、不可写；开关翻过去会回弹 | 属于预期行为——开关会弹回来并刷新。要永久关掉它，请停掉注入它的那个插件 |
| 选择面板里少了几个组 | 那些 server 在保存选择之后从 MCP 配置里被删了 | 重新打开 ⚙ 面板；失效条目会在下次加载时自动过滤 |
| 装完插件不加载 | 路径不对，或者应用没重启 | 确认目录在 `$HERMES_HOME/plugins/tool-group-toggles/`，然后重启 Hermes。到 `~/.hermes/logs/desktop.log` 看 `runtime load failed` |
| 装完了但那行还是不出来 | 便携包默认装成**禁用**状态 | `hermes plugins enable tool-group-toggles`（或重装时加 `--enable`） |
| `check-updates` 里看不到它 | 手动 clone 的，没有来源记录 | `hermes plugins adopt tool-group-toggles` |
| 界面文案语言不对 | 应用语言不在本插件登记的语种里（只登记了 en / zh / zh-hant） | 其它语言会自动回落到英文；若要补语种，在 `desktop/plugin.js` 的 `MESSAGES` 里加一项 |

## 界面语言

插件自带**语言包**，跟随应用的语言（`display.language`）显示。
插件不会反过来改应用的语言——它只是用用户选的那一种回答。

| 应用语言 | 齿轮 tooltip | 选择面板标题 | 开 / 关 |
|---|---|---|---|
| `en` | Manage the tool groups shown | Choose the tool groups to show | on / off |
| `zh` | 管理显示的工具组 | 勾选要显示的工具组 | 开 / 关 |
| `zh-hant` | 管理顯示的工具組 | 勾選要顯示的工具組 | 開 / 關 |

其他语言一律回落到本插件的 `en` 语言包，所以任何语言下这行都读得懂。
插件的显示名也遵循同一规则。

这些文案放在 `desktop/plugin.js` 里的 `MESSAGES` 对象中——**必须内联**，
因为 blob 加载器只解析 `@hermes/plugin-sdk`、`react`、`react/jsx-runtime`，
独立的语言文件不会被加载。

解析顺序（Hermes 自己的规则，见 `apps/desktop/src/i18n/plugin-i18n.ts`）：
当前语言 → 本插件的 `en` 语言包 → 键名本身。

## 卸载

```bash
rm -rf "$HERMES_HOME/plugins/tool-group-toggles"
rm -rf "$HERMES_HOME/desktop-plugins/tool-group-toggles"   # 物化出来的那份
```

然后重启 Hermes。`localStorage` 里的那条记录（`hermes.tool-group-toggles.visible`）留着也不影响。

## 许可

MIT，见 [LICENSE](LICENSE)。
