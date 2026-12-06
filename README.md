# 我的插件（My Plugins）

> 一个侧栏面板插件，两个视图：一边盘点本机自建插件的发布状态，一边把三个账号云端的插件跟本机对账，缺的直接拉下来装。

## 一、它解决什么

自建插件多了以后，「哪个发过 GitHub、哪个上过商城、哪个只是本机在跑」全靠记忆；换一台机器之后，「云端有、本机没装」也得一个个搜。这个面板两个视图各管一头：

- **插件清单**：每次打开重新扫磁盘和三个平台，给出每个插件的通道状态和下一步动作；本机没装、又没有任何对外通道的插件归到「回收站」。
- **云端拉取**：把商城、npm、GitHub 三个账号下的插件合成一张云端清单，跟本机已装 bundle 对比，缺的排成安装任务。

面板位置：侧栏图标（清单 + 勾），主区为全屏面板，标题「我的插件 / My Plugins」，头部两个视图按钮切换。

## 二、数据口径

| 通道 | 判定依据 | 说明 |
| :--- | :--- | :--- |
| GitHub | 本地 `.git/config` 里的 remote；没有 remote 时按账号名探测 `github.com/<账号>/<包名>` | owner 必须命中作者别名；仓库属于别人时标「不是你的账号」 |
| 插件商城 | `awesome-dsh-plugin.com/plugins.json` 注册表条目的 `owner` | owner 命中别名 = 已上架；同名被他人占用单列「名字被占」 |
| npm | `registry.npmjs.org/<包名>` 的 `repository` / `author` / `maintainers` | 命中别名 = 自己发布的；包存在但归属他人 = 「名字被占」 |

三个数据源各有一份缓存，默认 6 小时过期，刷新在后台跑，不阻塞首屏。

**回收站判定**：本机没装 + GitHub、商城、npm 三条通道全空 → 按废弃处理。只按「没装」判废不够稳：换一台机器打开面板时所有插件都没装，那不算废弃。

**两路发现**：清单里的插件有两个来源，缺一不可——

- **源码目录**：默认根目录下递归扫 `package.json`，带 `dsh.bundle` 或 `dsh.client` 就算插件。
- **已装包**：当前 profile 的 `dependencies` 里每个包（`link:` / `file:` 指向源码，其余读 `node_modules`），只有**作者是自己**的才收——判定看 `author` / `maintainers` / `repository` 的 owner / 包名作用域，任一处命中 `authorAliases` 就算。

第二条是关键：换一台电脑只装了包、没有源码目录时，清单不会再显示「没有扫到自建插件」。

## 三、版本一致性

本机版本和云端版本对不上时，清单顶部会出现「版本不一致」提示条，逐条列出本机版本、云端版本和云端来源（npm / GitHub release / 商城），并给一个动作：

| 状态 | 判据 | 面板给的动作 |
| :--- | :--- | :--- |
| 本机超前 | 本机版本 > 云端最高版本 | `上传本机`：走发布流程，把这份推上 npm / GitHub / 商城 |
| 云端超前 | 云端最高版本 > 本机版本 | `拉取云端`：按 `包名@版本` 直接装到本机 profile |
| 一致 | 两边版本相同 | 只显示，不给动作 |
| 未知 | 本机没有版本号，或云端三条通道都查不到 | 不提示 |

**云端版本怎么取**：npm 取 dist-tags 的 latest；GitHub 取最新 release 的 tag；商城取条目里的 `version`。三处都有时取最高的那个当云端版本。

## 四、配置

插件在 `cordis.patch.yml` 里注册，配置项都在这里改：

```yaml
config:
  authorAliases:        # 认领 GitHub owner / 商城 owner / npm maintainer / 已装包作者
    - Refreshing-CZQ
    - 木羽之风
    - 沐雨栉风
    - zching_chen_
  githubAccounts:       # 只在这个列表里的账号才用于仓库探测
    - Refreshing-CZQ
  npmMaintainers:       # 云端拉取：按 maintainer 搜 npm 包
    - zching_chen_
  marketOwners:         # 云端拉取：商城条目按 owner 认领
    - Refreshing-CZQ
    - 木羽之风
    - zching_chen_
  cloudCacheMinutes: 10 # 云端清单缓存分钟数
  excludeKeys:          # 不扫描的包名（自身等）
    - dsh-my-plugins
  cacheHours: 6
  # roots:              # 覆盖默认扫描根目录
  #   - C:\Users\MI\Documents\DSH Plugins
```

默认扫描根目录：`~/Documents/DSH Plugins` 与 `~/Documents/AI提效项目`，递归 3 层，跳过 `node_modules`、`dist`、`_` 开头与 `.` 开头的目录。

## 五、目录结构

```
dsh-my-plugins/
  index.js            Host 半边：扫盘、抓三个数据源、挂 /my-plugins 路由
  cloud.js            云端拉取半边：抓三个账号的云端清单、对账、安装任务
  client.js           浏览器半边：侧栏图标 + 两个视图的面板 UI
  cordis.patch.yml    插件注册与配置
  config.local.json   本地配置（每次请求都读，改完点刷新即生效）
  locale/zh.json      面板标题与描述
  locale/en.json
  icon.svg            侧栏图标
  .verify/            本地干跑与冒烟脚本（不随包发布）
```

路由：`GET /my-plugins/scan.json`（`?force=1` 强制刷新缓存）、`POST|GET /my-plugins/refresh.json`；云端拉取另有 `/my-plugins/cloud/scan.json`、`/cloud/install.json`、`/cloud/job.json`。

## 六、批量发布（勾选后发）

发布区是一张可勾选的插件清单，只有勾上的插件会被发出去——不是所有自建插件都该公开。

| 控件 | 作用 |
| :--- | :--- |
| 每行的 `G` / `M` / `N` | GitHub / 商城 / npm 三个通道的当前状态，实心=已上 |
| 全选 / 清空 / 只选待补齐 | 一键勾选；「只选待补齐」只勾还缺通道的那些 |
| 脱敏审核 | 对勾中的插件逐个扫描，行内显示「脱敏通过」或「阻塞 N」 |
| 一键三平台 | 对勾中的每个插件：GitHub（`git push` + tag + `gh release`）与 npm（`npm publish`）并行，两条结束后自动提商城 PR |
| 仅 GitHub | 只推仓库和 release，不动 npm 与商城 |

批量是**串行**逐个发，最多一次 30 个；单个插件被脱敏审核拦下或某个通道失败，只记它自己失败，不会中断其它插件。结束后逐个列出结果，并给出 `完成 x/y` 与被拦截数。

商城那条走 fork + PR，步骤固定：

1. `gh repo fork awesome-dsh-plugin/awesome-dsh-plugin`（已 fork 则跳过）
2. 克隆自己的 fork，`git fetch upstream main` 后 `reset --hard`，保证基于最新主分支
3. 写 `data/plugins/<owner>__<repo>.yml`（字段：`url` / `name` / `category` / `description.en` / `description.zh`）
4. 推分支 `market/<owner>__<repo>`，`gh pr create` 到 `main`；已存在同分支 PR 时复用其链接

前提：`gh auth login` 已登录；npm 发布还要 `npm login`（没登录时 GitHub 与商城照常，只有 npm 会失败）；仓库得先在 GitHub 上存在，商城条目才有可指向的地址。PR 合并时间取决于注册表维护者，合并后下一次抓取才会出现在面板的「已上架」。

## 七、脱敏审核

发布是不可逆的对外动作，所以任何通道开动之前先扫一遍插件源码。命中 block 级规则时接口直接返回 403，**一个通道都不会发**。

| 级别 | 规则 |
| :--- | :--- |
| block | 公司名、公司域名、公司邮箱、内网 IP（10.x / 172.16-31.x / 192.168.x）、内网主机名（`.corp` / `.intra` / `.internal`）、内部系统名（五套内部平台名）、GitHub 令牌、`sk-` 密钥、AWS 密钥、私钥块 |
| warn | 整车项目代号、本机绝对路径、工号、泛化凭据写法 |

规则词不在源码里写字面量：词表由片段拼接构造，避免「用面板发面板自己」时被自己的规则拦下。要加自己的敏感词，走下面的 `auditExtraPatterns`。

扫描范围是插件目录下所有文本文件（递归 6 层，跳过 `.git`、`node_modules`、`dist`、`.verify`、`_backup` 与二进制）。三个通道暴露面不同，但一律按「全量源码都会公开」来审：GitHub 推的是整个仓库，npm 打的是 `files` 里的文件，商城 PR 会把 description 写进公开注册表。

在 `config.local.json` 里可以追加规则和白名单：

```json
{
  "auditExtraPatterns": [{ "label": "项目代号", "pattern": "Project-[A-Z]{3}", "level": "block" }],
  "auditAllowPatterns": ["dsh-my-plugins", "这个项目本身就是公开的"]
}
```

`auditExtraPatterns` 支持字符串或 `{label, pattern, level}`；`auditAllowPatterns` 是正则数组，命中的整行会被豁免。白名单要慎用，它只该放过确实公开过的字样。

## 八、改完代码怎么生效

| 改了什么 | 生效方式 |
| :--- | :--- |
| 扫描 / 判定 / 快照逻辑（`index.js` 里的数据函数） | 点面板右上角「重新扫描」或重新打开面板。Host 按文件 mtime 自动重新 import 一次，不用重启 DSH |
| 作者别名、扫描范围、排除名单 | 改包内 `config.local.json`，点刷新即生效（该文件每次请求都会读） |
| 路由、发布流程、`inject` 声明 | 属于插件注册层，热载不覆盖，需要重载插件或重启 DSH |

| 面板前端（`client.js`） | DSH 生产模式不做前端热更，需要重启 DSH 才会加载新文案 |

热载失败（新代码有语法错）时保留上一次成功的版本，面板不会白屏。

## 九、本地干跑

```powershell
node .verify\test-scan.mjs          # 只扫本地，不联网
node .verify\test-scan.mjs --live   # 真抓 GitHub / 商城 / npm 再算一遍
node .verify\merge-smoke.mjs        # 用 React 桩渲染两个视图，抓渲染期异常
node .verify\sync-smoke.mjs         # 喂真实快照，验证版本一致性提示条和动作按钮
```

## 十、云端拉取视图

**云端清单**从三个账号各取一份，按包名归一后合并，同一个插件只出现一条：

| 通道 | 怎么取 | 怎么算「是你的」 |
| :--- | :--- | :--- |
| 商城 | `awesome-dsh-plugin.com/plugins.json` | 条目的 `owner` 命中 `marketOwners` |
| npm | `registry.npmjs.org/-/v1/search` 按 `maintainer:` 搜 | 最新版本声明了 `dsh.bundle` 或 `dsh.client` |
| GitHub | 列账号仓库，读默认分支的 `package.json` | 同样声明了 dsh 字段；fork 和归档仓库跳过 |

**跟本机对账**：本机状态取自当前 profile 的 `pluginManager.listBundles`。没同名 bundle 的进「待拉取」；`link:` 来源标「本地链接（开发目录）」；云端版本更高的进「有更新」。

**下载量与星数**：npm 走 `api.npmjs.org/downloads/point/last-week/<包名>` 取本周下载；**接口返回 404 表示 npm 还没统计到（新包有 1–3 天延迟），面板显示「待统计」而不是 0**，出数后自动补上。GitHub 星取仓库的 `stargazers_count`；商城星取注册表条目的 `stars`。两个视图都能看到：云端卡片里逐条标，插件清单里按包名从同一份快照补一行「云端数据」；云端视图顶部另有本周下载与 GitHub 星的总数。**0 也照显**：接口确实返回 0 时写 `↓0/周`、`★0`，不隐藏。

**一键安装**：把选中的插件排成一个任务逐个调 `pluginManager.installBundle`，一个失败只记它自己，不中断后面的。装完新插件要刷新页面，侧栏图标才会出现。

路由：`GET /my-plugins/cloud/scan.json`（`?force=1` 强制重抓）、`POST /my-plugins/cloud/install.json`、`GET /my-plugins/cloud/job.json?id=...`。

## Backup

- 商城注册表：<https://awesome-dsh-plugin.com/plugins.json>
- 上架方式：向 <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin> 提 PR，在 `data/plugins/` 下加一个条目 YAML
- 缓存文件：`%USERPROFILE%\.dsh\profiles\desktop\my-plugins\`（`market-cache.json`、`npm-cache.json`、`github-cache.json`、`cloud-cache.json`）
- 待补：面板还没有「一键复制待办清单」入口；回收站目前只标记不提供删除动作；云端安装任务不跨进程恢复
