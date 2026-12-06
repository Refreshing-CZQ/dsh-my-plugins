## v1.2.0 · 云端拉取视图

「我的插件」从「只看本机」扩到「跟云端对账」。

- **云端清单**：商城注册表（awesome-dsh-plugin.com）、npm（按 maintainer 搜）、GitHub（三个账号的仓库）各取一份，按包名归一后同一插件只留一条
- **对账**：跟当前 profile 的已装 bundle 比对，缺的进「待拉取」，云端版本更高的进「有更新」，`link:` 来源单独标成本地开发目录
- **一键安装**：选中的插件排成任务逐个调 `pluginManager.installBundle`，单个失败只记它自己，不中断后面的
- **下载量与星数**：npm 本周下载、GitHub stars、商城 stars；npm 新包统计有 1–3 天延迟，接口 404 显示「待统计」而不是 0
- **npm 元数据**：`package.json` 补上 `repository` / `author` / `keywords`，商城才能把 GitHub 仓库和 npm 包对上

安装：`dsh plugin --profile desktop add @zching_chen_/dsh-my-plugins@1.2.0`
