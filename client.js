// 「我的插件」侧栏面板 · 浏览器半
// 数据全部来自宿主路由 /my-plugins/scan.json：本地源码扫描 + GitHub remote + 商城注册表 + npm
// 样式取设计规范/审美偏好.md 的奶白香槟金：语义色只用「成功绿 + 警示褐」两个。
window.__ModuleLoader__.load({
  id: '@zching_chen_/dsh-my-plugins',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    const PANEL = 'my-plugins'
    const BASE = '/my-plugins'
    const BUILD = '1.3.0'
    const STYLE_ID = 'my-plugins-style'
    const NUMERALS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮']

    const CSS = `
.mp-root{--mp-bg:#fbfaf7;--mp-surface:#fff;--mp-surface-2:#f5f3ee;--mp-line:#e7e2d6;--mp-line-2:#d6cdb9;--mp-ink:#241f19;--mp-ink-2:#5f584c;--mp-gold:#b08d57;--mp-gold-deep:#7d5f24;--mp-gold-soft:#f7f2e6;--mp-ok:#3f6b4a;--mp-ok-bg:#edf3ee;--mp-warn:#7a4f18;--mp-warn-bg:#fbf1de;--mp-err:#a23b2e;--mp-err-bg:#fbede9;color-scheme:light;height:100%;width:100%;max-width:100%;min-width:0;display:flex;flex-direction:column;background:var(--mp-bg);color:var(--mp-ink);font-size:14px;-webkit-font-smoothing:antialiased}
.mp-head{display:flex;align-items:center;gap:13px;padding:22px 32px 16px;border-bottom:1px solid var(--mp-line);background:var(--mp-bg)}
.mp-title{font-size:16.5px;font-weight:650;letter-spacing:.3px;color:var(--mp-ink)}
.mp-build{font-size:10.5px;color:var(--mp-gold-deep);font-family:var(--mp-mono);opacity:.6;letter-spacing:.3px}
.mp-upd{flex:1;font-size:11px;color:var(--mp-ink-2);font-family:var(--mp-mono);font-variant-numeric:tabular-nums;opacity:.85}
.mp-ghost{font-size:12px;padding:5px 13px;border-radius:10px;border:1px solid var(--mp-line);background:var(--mp-surface);color:var(--mp-ink-2);cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.mp-ghost:hover{background:var(--mp-gold-soft);border-color:var(--mp-gold);color:var(--mp-gold-deep)}
.mp-ghost:disabled{opacity:.5;cursor:default}
.mp-scroll{flex:1;overflow-y:auto;overflow-x:hidden;padding:26px 24px 48px;background:var(--mp-bg)}
.mp-scroll::-webkit-scrollbar{width:10px}
.mp-scroll::-webkit-scrollbar-thumb{background:var(--mp-line-2);border-radius:5px;border:3px solid var(--mp-bg)}
.mp-wrap{max-width:600px;width:100%;margin:0;min-width:0}
.mp-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:13px;margin-bottom:13px}
.mp-stat{padding:16px 16px 13px;border-radius:16px;background:var(--mp-surface);border:1px solid var(--mp-line);box-shadow:0 1px 2px rgba(90,74,48,.05);min-width:0}
.mp-stat-v{font-size:26px;font-weight:650;line-height:1.2;font-variant-numeric:tabular-nums;color:var(--mp-ink);white-space:nowrap}
.mp-stat-v i{font-style:normal;font-size:13px;color:var(--mp-ink-2);font-weight:400;margin-left:3px}
.mp-stat-l{margin-top:4px;font-size:10.5px;letter-spacing:.3px;color:var(--mp-ink-2);line-height:1.5}
.mp-stat.is-gold .mp-stat-v{color:var(--mp-gold-deep)}
.mp-cov{margin-bottom:26px;padding:16px 22px;border-radius:16px;background:var(--mp-surface);border:1px solid var(--mp-line);box-shadow:0 1px 2px rgba(90,74,48,.05)}
.mp-cov-row{display:flex;align-items:baseline;gap:10px;margin-bottom:10px}
.mp-cov-t{font-size:12px;color:var(--mp-ink-2)}
.mp-cov-t b{color:var(--mp-ink);font-weight:650;font-variant-numeric:tabular-nums}
.mp-cov-note{margin-left:auto;font-size:11px;color:var(--mp-ink-2);font-family:var(--mp-mono)}
.mp-bar{height:8px;border-radius:5px;background:var(--mp-surface-2);border:1px solid var(--mp-line);overflow:hidden;display:flex}
.mp-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8914c,#96702f)}
.mp-bar b{display:block;height:100%;background:var(--mp-line-2)}
.mp-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.mp-chip{font-size:12px;padding:5px 13px;border-radius:10px;border:1px solid var(--mp-line);background:var(--mp-surface);color:var(--mp-ink-2);cursor:pointer;transition:background .15s,color .15s,border-color .15s;font-variant-numeric:tabular-nums}
.mp-chip:hover{border-color:var(--mp-line-2);color:var(--mp-ink)}
.mp-chip.is-on{background:var(--mp-gold-soft);border-color:var(--mp-gold);color:var(--mp-gold-deep);font-weight:650}
.mp-chip.is-archive{border-style:dashed;color:var(--mp-ink-2)}
.mp-chip.is-archive.is-on{background:var(--mp-surface-2);border-color:var(--mp-line-2);color:var(--mp-ink)}
.mp-item{position:relative;margin-bottom:16px;padding:22px 24px;border-radius:16px;background:var(--mp-surface);border:1px solid var(--mp-line);box-shadow:0 1px 2px rgba(90,74,48,.05);transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease;min-width:0}
.mp-item:hover{border-color:var(--mp-line-2);box-shadow:0 4px 14px rgba(90,74,48,.09);transform:translateY(-1px)}
.mp-item.is-archived{background:var(--mp-surface-2);opacity:.82;box-shadow:none}
.mp-item.is-archived:hover{opacity:1}
.mp-arch-note{margin-bottom:16px;padding:13px 16px;border-radius:10px;border-left:3px solid var(--mp-line-2);background:var(--mp-surface-2);font-size:12px;line-height:1.72;color:var(--mp-ink-2)}
.mp-arch-note b{color:var(--mp-ink);font-weight:650}
.mp-why{margin-top:10px;font-size:11px;line-height:1.7;color:var(--mp-ink-2)}
.mp-picks{max-height:232px;overflow-y:auto;margin-top:12px;border:1px solid var(--mp-line);border-radius:10px;background:var(--mp-surface)}
.mp-pick{display:flex;align-items:center;gap:9px;padding:7px 12px;font-size:12px;color:var(--mp-ink);cursor:pointer;border-bottom:1px solid var(--mp-line)}
.mp-pick:last-child{border-bottom:none}
.mp-pick:hover{background:var(--mp-surface-2)}
.mp-pick input{accent-color:var(--mp-gold);width:13px;height:13px;flex:none}
.mp-pick-name{font-family:var(--mp-mono);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-pick-v{font-family:var(--mp-mono);font-size:11px;color:var(--mp-ink-2);flex:none}
.mp-pick-ch{display:flex;gap:4px;flex:none}
.mp-pick-ch i{font-style:normal;font-size:9.5px;font-family:var(--mp-mono);width:15px;height:15px;line-height:15px;text-align:center;border-radius:4px;border:1px solid var(--mp-line);color:var(--mp-line-2)}
.mp-pick-ch i.on{background:var(--mp-ok-bg);border-color:var(--mp-ok);color:var(--mp-ok);font-weight:700}
.mp-pick-a{font-size:10.5px;flex:none;color:var(--mp-ink-2)}
.mp-pick-a.bad{color:var(--mp-err)}
.mp-pick-a.good{color:var(--mp-ok)}
.mp-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.mp-num{width:26px;height:26px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-family:var(--mp-mono);font-size:13px;font-weight:600;color:var(--mp-gold-deep);background:var(--mp-gold-soft);border:1px solid var(--mp-line);flex:0 0 auto}
.mp-name{font-family:var(--mp-mono);font-size:15.5px;font-weight:650;letter-spacing:-.2px;color:var(--mp-ink)}
.mp-ver{font-family:var(--mp-mono);font-size:11px;color:var(--mp-gold-deep);background:var(--mp-gold-soft);border:1px solid var(--mp-line);border-radius:6px;padding:0 5px;line-height:20px}
.mp-tag{font-size:11px;line-height:20px;padding:0 9px;border-radius:6px;color:var(--mp-ink-2);background:var(--mp-surface-2);border:1px solid var(--mp-line)}
.mp-state{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:11px;color:var(--mp-ink-2)}
.mp-state .mp-dot{width:6px;height:6px;border-radius:50%;background:var(--mp-ok);display:inline-block}
.mp-state.is-off .mp-dot{background:var(--mp-line-2)}
.mp-desc{margin:10px 0 0;font-size:13px;line-height:1.74;color:var(--mp-ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mp-chans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}
.mp-chan{padding:10px 13px;border-radius:10px;background:var(--mp-surface-2);border:1px solid var(--mp-line);min-width:0}
.mp-chan.is-ok{background:var(--mp-ok-bg);border-color:#cfdfd3}
.mp-chan.is-warn{background:var(--mp-warn-bg);border-color:#ecdcbe}
.mp-chan-h{display:flex;align-items:center;gap:6px;font-size:10.5px;letter-spacing:.6px;text-transform:uppercase;color:var(--mp-ink-2)}
.mp-chan-h em{width:6px;height:6px;border-radius:50%;background:var(--mp-line-2);display:inline-block;font-style:normal}
.mp-chan.is-ok .mp-chan-h em{background:var(--mp-ok)}
.mp-chan.is-warn .mp-chan-h em{background:var(--mp-warn)}
.mp-chan-m{margin-top:4px;font-size:12.5px;font-weight:650;color:var(--mp-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-chan.is-ok .mp-chan-m{color:var(--mp-ok)}
.mp-chan.is-warn .mp-chan-m{color:var(--mp-warn)}
.mp-chan-s{margin-top:2px;font-size:10.5px;color:var(--mp-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.mp-next{margin-top:16px;padding:11px 15px;border-radius:10px;border-left:3px solid var(--mp-warn);background:var(--mp-warn-bg);font-size:12px;line-height:1.72;color:var(--mp-warn)}
.mp-next-h{font-weight:650;margin-bottom:3px;font-size:10.5px;letter-spacing:1px;text-transform:uppercase;opacity:.9}
.mp-next ul{margin:0;padding-left:15px}
.mp-next li{margin-top:2px}
.mp-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:10px;margin-top:16px;font-size:11px;color:var(--mp-ink-2);min-width:0}
.mp-path{font-family:var(--mp-mono);color:var(--mp-ink-2);min-width:0;flex:0 1 auto;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-links{display:flex;gap:16px;flex-wrap:wrap;margin-left:auto}
.mp-links a{font-size:12px;color:var(--mp-gold-deep);text-decoration:none;border-bottom:1px solid transparent;transition:border-color .15s,color .15s}
.mp-links a:hover{border-bottom-color:var(--mp-gold);color:var(--mp-gold)}
.mp-pipe{margin-top:26px;background:var(--mp-surface);border:1px solid var(--mp-line);border-radius:16px;padding:2px 22px;box-shadow:0 1px 2px rgba(90,74,48,.05)}
.mp-pipe>summary{list-style:none;cursor:pointer;padding:16px 0;display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:650;color:var(--mp-ink)}
.mp-pipe>summary::-webkit-details-marker{display:none}
.mp-pipe-b{padding-bottom:22px}
.mp-step{display:flex;gap:10px;margin-top:13px}
.mp-step-n{flex:0 0 auto;width:20px;height:20px;border-radius:50%;border:1px solid var(--mp-gold);color:var(--mp-gold-deep);font-size:11px;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums}
.mp-step-b{flex:1;min-width:0}
.mp-step-t{font-size:12.5px;font-weight:650;color:var(--mp-ink)}
.mp-step-d{margin-top:2px;font-size:12px;line-height:1.72;color:var(--mp-ink-2)}
.mp-code{margin-top:10px;padding:11px 14px;border-radius:10px;border:1px solid var(--mp-line);background:var(--mp-surface-2);color:var(--mp-ink);font-family:var(--mp-mono);font-size:11.5px;line-height:1.7;overflow-x:auto;white-space:pre}
.mp-note{margin-top:13px;font-size:11px;line-height:1.7;color:var(--mp-ink-2)}
.mp-err{margin-bottom:13px;padding:10px 14px;border-radius:10px;font-size:12px;color:var(--mp-err);background:var(--mp-err-bg);border-left:3px solid var(--mp-err)}
.mp-empty{padding:64px 0;text-align:center}
.mp-empty-t{font-size:14.5px;font-weight:650;margin-bottom:7px;color:var(--mp-ink)}
.mp-empty-s{font-size:12.5px;line-height:1.9;color:var(--mp-ink-2);max-width:460px;margin:0 auto}
.mp-views{display:flex;gap:6px;margin-left:2px}
.mp-view{font-size:11.5px;padding:5px 11px;border-radius:9px;border:1px solid var(--mp-line);background:var(--mp-surface);color:var(--mp-ink-2);cursor:pointer;transition:background .15s,color .15s,border-color .15s;white-space:nowrap}
.mp-view:hover{border-color:var(--mp-line-2);color:var(--mp-ink)}
.mp-view.is-on{background:var(--mp-gold-soft);border-color:var(--mp-gold);color:var(--mp-gold-deep);font-weight:650}
.mp-primary{font-size:12.5px;padding:7px 15px;border-radius:10px;border:1px solid var(--mp-gold);background:var(--mp-gold);color:#fff;cursor:pointer;font-weight:650;white-space:nowrap;transition:filter .15s,opacity .15s}
.mp-primary:hover{filter:brightness(1.06)}
.mp-primary:disabled{opacity:.45;cursor:default;filter:none}
.mp-sources{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.mp-src{display:flex;align-items:center;gap:7px;padding:6px 12px;border-radius:10px;background:var(--mp-surface);border:1px solid var(--mp-line);font-size:11.5px;color:var(--mp-ink-2);font-variant-numeric:tabular-nums}
.mp-src em{width:6px;height:6px;border-radius:50%;background:var(--mp-ok);font-style:normal;flex:none}
.mp-src b{font-weight:650;color:var(--mp-ink)}
.mp-src.is-err{border-color:#e6c4bb;background:var(--mp-err-bg);color:var(--mp-err)}
.mp-src.is-err em{background:var(--mp-err)}
.mp-src.is-err b{color:var(--mp-err)}
.mp-item.is-missing{border-left:3px solid var(--mp-gold)}
.mp-cloud-local{margin-top:12px;font-size:11.5px;line-height:1.7;color:var(--mp-ink-2);font-variant-numeric:tabular-nums}
.mp-cloud-local.is-ok{color:var(--mp-ok)}
.mp-cloud-local.is-warn{color:var(--mp-warn)}
.mp-sync{border-color:var(--mp-line-2)}
.mp-sync-list{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.mp-sync-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;padding:6px 9px;border-radius:9px;background:var(--mp-gold-soft);border:1px solid var(--mp-line);min-width:0}
.mp-sync-name{font-weight:600;color:var(--mp-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
.mp-sync-ver{font-family:var(--mp-mono);font-size:11.5px;padding:1px 6px;border-radius:6px;background:var(--mp-surface);border:1px solid var(--mp-line);font-variant-numeric:tabular-nums}
.mp-sync-ver.is-cloud{color:var(--mp-warn);border-color:var(--mp-line-2)}
.mp-sync-arrow{color:var(--mp-ink-2);font-family:var(--mp-mono)}
.mp-sync-src{font-size:10.5px;color:var(--mp-ink-2);font-family:var(--mp-mono)}
.mp-sync-act{margin-left:auto;display:flex;align-items:center;gap:6px}
.mp-note.is-ok{color:var(--mp-ok)}
.mp-note.is-err{color:var(--mp-err)}
.mp-act{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:15px}
.mp-job{margin-bottom:18px;padding:16px 20px;border-radius:16px;background:var(--mp-surface);border:1px solid var(--mp-gold);box-shadow:0 2px 10px rgba(176,141,87,.12)}
.mp-job-h{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:650;flex-wrap:wrap}
.mp-job-h span{font-family:var(--mp-mono);font-size:11px;color:var(--mp-ink-2);font-weight:400}
.mp-bar{height:7px;border-radius:5px;background:var(--mp-surface-2);border:1px solid var(--mp-line);overflow:hidden;margin:12px 0 10px}
.mp-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8914c,#96702f);transition:width .3s}
.mp-jrow{display:flex;gap:8px;align-items:flex-start;font-size:11.5px;line-height:1.65;padding:3px 0;color:var(--mp-ink-2)}
.mp-jrow em{font-style:normal;flex:none;width:14px;text-align:center}
.mp-jrow b{font-weight:650;color:var(--mp-ink);font-family:var(--mp-mono);word-break:break-all}
.mp-jrow.is-ok b{color:var(--mp-ok)}
.mp-jrow.is-fail b{color:var(--mp-err)}
.mp-jrow.is-fail span{color:var(--mp-err)}
.mp-jrow.is-run b{color:var(--mp-gold-deep)}
`

    const COPY = {
      zh: {
        title: '我的插件',
        refresh: '重新扫描',
        refreshHint: '重新扫描本地插件目录，并强制重抓 GitHub / 商城 / npm（约 10 秒）',
        scanning: '扫描中…',
        loading: '正在盘点本机插件…',
        empty: '没扫到自建插件',
        emptyHint:
          '面板会扫描 DSH Plugins 与 AI提效项目 下的插件包（package.json 里带 dsh.bundle 或 dsh.client）。如果你的源码放在别的目录，在 cordis.patch.yml 里给 my-plugins 补 roots。',
        total: '自建插件',
        github: '已上 GitHub',
        market: '已上商城',
        allThree: '三通道齐全',
        coverage: '上线覆盖',
        coverageNote: 'GitHub · 商城 · npm',
        statActive: '活跃',
        filterAll: '全部',
        filterLocal: '仅本地',
        filterGithub: '有 GitHub',
        filterMarket: '已上商城',
        filterNpm: '已上 npm',
        pubTitle: '发布',
        pubOtpHint: 'npm 6 位动态码（没开 2FA 可留空）',
        pubBoth: '一键三平台',
        pubGithub: '仅 GitHub',
        pubPrecheck: '预检',
        pubAudit: '脱敏审核',
        pubAuditing: '审核中…',
        pubAuditPass: '脱敏通过',
        pubAuditFail: '审核未通过，已阻止发布',
        pubAuditScanned: '已扫描文件',
        pubChecking: '检查中…',
        pubMarket: '商城 PR',
        pubBlocked: '阻塞项',
        pubWarn: '提醒',
        pubReady: '就绪',
        pubMarketCat: '商城分类',
        pubPickAll: '全选',
        pubPickNone: '清空',
        pubPickTodo: '只选待补齐',
        pubBatchDone: '批量完成',
        pubBusy: '发布中…',
        pubWinner: '先完成',
        filterArchive: '回收站',
        archiveHint:
          '本机没安装、而且 GitHub / 商城 / npm 三条通道全空的插件，按废弃处理。源码目录还留在磁盘上，要捡回来就在 settings 里重新装回本机，下一次扫描它会自动回到主列表。',
        whyInstalled: '本机未安装',
        whyNoGithub: '未上 GitHub',
        whyNoMarket: '未上商城',
        whyNoNpm: '未发 npm',
        whyTitle: '判定依据',
        archived: '已废弃',
        installed: '本机已装',
        notInstalled: '本机未装',
        chGithub: 'GitHub',
        chMarket: '插件市场',
        chNpm: 'npm',
        next: '下一步',
        path: '源码',
        repoLink: '仓库 ↗',
        pageLink: '商城页 ↗',
        npmLink: 'npm ↗',
        pipeTitle: '三条通道怎么补齐',
        step1t: '建 GitHub 仓库并推送',
        step1d: '商城收录、别人安装都从这里取源码，先把仓库建起来是最省事的起点。',
        step2t: '向插件市场提条目',
        step2d: 'fork awesome-dsh-plugin，在 data/plugins/ 下新增一个 YAML 就是完整投稿，README 与站点会自动重建。',
        step3t: 'npm 发布（可选）',
        step3d: '只有需要 dsh plugin add <包名> 直装、或想让别人免 GitHub 也能装时再做。',
        note: '判定口径：GitHub 看源码目录的 .git remote 是否指向你的账号；商城看 awesome-dsh-plugin 注册表里有没有你名下的条目；npm 查 registry.npmjs.org 是否存在该包。',
        takenWarn: '名字被占',
        heldBy: '先占者',
        pushed: '已上传',
        probed: '探测命中 · 本地未配 remote',
        notYours: '不是你的账号',
        byMaintainer: '维护者认领',
        collected: '已收录',
        notPushed: '未上传',
        noRepo: '没有仓库',
        initOnly: '只有本地仓库',
        noRemote: '没有远程地址',
        listed: '已上架',
        absent: '未上架',
        waitPr: '待提 PR',
        npmOff: '未发布',
        npmOptional: '可选',
        unknown: '待抓取',
        refreshing: '正在抓取注册表…',
        failed: '读取失败',
      },
      en: {
        title: 'My Plugins',
        refresh: 'Rescan',
        refreshHint: 'Rescan local plugin folders and force-refresh GitHub / market / npm (about 10s)',
        scanning: 'Scanning…',
        loading: 'Inventorying local plugins…',
        empty: 'No plugins found',
        emptyHint:
          'The panel scans for packages whose package.json declares dsh.bundle or dsh.client under DSH Plugins and AI提效项目. Add more roots to the my-plugins config in cordis.patch.yml if your sources live elsewhere.',
        total: 'Plugins',
        github: 'On GitHub',
        market: 'In market',
        allThree: 'All three',
        coverage: 'Publication coverage',
        coverageNote: 'GitHub · market · npm',
        statActive: 'active',
        filterAll: 'All',
        filterLocal: 'Local only',
        filterGithub: 'Has GitHub',
        filterMarket: 'In market',
        filterNpm: 'On npm',
        pubTitle: 'Publish',
        pubOtpHint: 'npm 6-digit code (empty if no 2FA)',
        pubBoth: 'Publish to all three',
        pubGithub: 'GitHub only',
        pubPrecheck: 'Precheck',
        pubAudit: 'Redaction audit',
        pubAuditing: 'Auditing…',
        pubAuditPass: 'Audit passed',
        pubAuditFail: 'Audit failed — publish blocked',
        pubAuditScanned: 'files scanned',
        pubChecking: 'Checking…',
        pubMarket: 'Market PR',
        pubBlocked: 'Blocking',
        pubWarn: 'Notes',
        pubReady: 'Ready',
        pubMarketCat: 'category',
        pubPickAll: 'All',
        pubPickNone: 'None',
        pubPickTodo: 'Only incomplete',
        pubBatchDone: 'Batch done',
        pubBusy: 'Publishing…',
        pubWinner: 'First done',
        filterArchive: 'Archive',
        archiveHint:
          'not installed here and with no GitHub repo, market entry or npm package — treated as retired. The source directories stay on disk; install one again and it returns to the main list on the next scan.',
        whyInstalled: 'not installed',
        whyNoGithub: 'no GitHub',
        whyNoMarket: 'no market entry',
        whyNoNpm: 'no npm package',
        whyTitle: 'Why archived',
        archived: 'Archived',
        installed: 'Installed',
        notInstalled: 'Not installed',
        chGithub: 'GitHub',
        chMarket: 'Market',
        chNpm: 'npm',
        next: 'Next',
        path: 'Source',
        repoLink: 'repo ↗',
        pageLink: 'market page ↗',
        npmLink: 'npm ↗',
        pipeTitle: 'Filling the three channels',
        step1t: 'Create and push the GitHub repo',
        step1d: 'The market and other machines install from the repo, so a pushed repo is the cheapest first step.',
        step2t: 'Submit a market entry',
        step2d: 'Fork awesome-dsh-plugin and add one YAML under data/plugins/; the README and site rebuild automatically.',
        step3t: 'Publish to npm (optional)',
        step3d: 'Only needed for dsh plugin add <name> installs or for machines without GitHub access.',
        note: 'How it is judged: GitHub reads the source tree .git remote; market checks the awesome-dsh-plugin registry for entries under your account; npm asks registry.npmjs.org.',
        takenWarn: 'Name taken',
        heldBy: 'held by',
        pushed: 'Pushed',
        probed: 'Found by probe · no local remote',
        notYours: 'other account',
        byMaintainer: 'via maintainer',
        collected: 'listed',
        notPushed: 'Not pushed',
        noRepo: 'no repo',
        initOnly: 'Local repo only',
        noRemote: 'no remote',
        listed: 'Listed',
        absent: 'Not listed',
        waitPr: 'PR pending',
        npmOff: 'Not published',
        npmOptional: 'optional',
        unknown: 'Fetching',
        refreshing: 'Fetching registry…',
        failed: 'Failed to load',
      },
    }

    let lang = /^en\b/i.test(navigator.language) ? 'en' : 'zh'
    const tr = () => COPY[lang] || COPY.zh

    // — 云端拉取视图的文案：单独放一块，避免跟「插件清单」那套键混在一起 —
    const CLOUD_COPY = {
      zh: {
        viewLocal: '插件清单',
        viewCloud: '云端拉取',
        refresh: '一键检索',
        scanning: '检索中…',
        installMissing: '一键安装缺失',
        installing: '安装中…',
        refreshPage: '刷新页面生效',
        cloud: '云端插件',
        missing: '待拉取',
        done: '已安装',
        updates: '有更新',
        downloads: '本周下载',
        stars: 'GitHub 星',
        pendingNote: '{n} 个新包的 npm 下载统计还没出（官方有 1–3 天延迟，出数后自动补上）',
        tabMissing: '待拉取',
        tabUpdates: '有更新',
        tabDone: '已安装',
        chMarket: '商城',
        chNpm: 'npm',
        chGithub: 'GitHub',
        notInstalled: '本机未安装',
        linked: '本地链接（开发目录）',
        installedLocal: '已安装',
        outdatedLocal: '云端有新版',
        install: '安装',
        update: '更新到新版',
        loading: '正在抓取云端清单…',
        emptyCloud: '云端还没有扫到插件',
        emptyCloudHint:
          '确认三个账号填对了：GitHub 登录名、npm 用户名、商城 owner。抓取在后台跑，抓完自动刷新。',
        emptyMissing: '云端插件本机都装好了',
        emptyMissingHint: '没有待拉取的插件；在别的机器上发布的新插件，下次检索会出现在这里。',
        emptyUpdates: '没有可更新的插件',
        emptyUpdatesHint: '本机版本都不低于云端版本。',
        emptyDone: '本机还没装过自己的云端插件',
        emptyFilter: '这个筛选下没有插件',
        failed: '加载失败',
        jobTitle: '安装任务',
        jobHint: '装完新插件要刷新页面，侧栏图标和面板才会出现。',
        jobDone: '成功',
        failedWord: '失败',
        skipped: '跳过',
        queued: '等待',
        running: '安装中',
        close: '关闭',
        sourceError: '抓取失败',
        accounts: '账号',
        refreshed: '更新于',
        summary: '成功 {ok} · 失败 {fail} · 跳过 {skip}',
        scanHint: '重新抓一遍三个云端清单',
        dataNote:
          '判定口径：商城按 owner、npm 按 maintainer 且声明 dsh 字段、GitHub 按仓库里的 package.json；已装按当前 profile 的 bundle 清单。',
      },
      en: {
        viewLocal: 'Inventory',
        viewCloud: 'Cloud pull',
        refresh: 'Scan now',
        scanning: 'Scanning…',
        installMissing: 'Install missing',
        installing: 'Installing…',
        refreshPage: 'Reload page',
        cloud: 'Cloud plugins',
        missing: 'Missing',
        done: 'Installed',
        updates: 'Updates',
        downloads: 'Weekly downloads',
        stars: 'GitHub stars',
        pendingNote: 'npm download stats for {n} new package(s) are not out yet (1–3 day lag; they fill in automatically)',
        tabMissing: 'Missing',
        tabUpdates: 'Updates',
        tabDone: 'Installed',
        chMarket: 'Market',
        chNpm: 'npm',
        chGithub: 'GitHub',
        notInstalled: 'Not installed here',
        linked: 'Local link (dev folder)',
        installedLocal: 'Installed',
        outdatedLocal: 'Newer in cloud',
        install: 'Install',
        update: 'Update',
        loading: 'Fetching cloud lists…',
        emptyCloud: 'No cloud plugins found yet',
        emptyCloudHint:
          'Check the three accounts: GitHub login, npm user, market owner. The scan runs in the background and refreshes itself.',
        emptyMissing: 'Everything in the cloud is already installed',
        emptyMissingHint: 'Nothing to pull. New plugins published elsewhere show up on the next scan.',
        emptyUpdates: 'No updates available',
        emptyUpdatesHint: 'Local versions are not older than the cloud ones.',
        emptyDone: 'No own cloud plugin installed here yet',
        emptyFilter: 'Nothing in this filter',
        failed: 'Failed to load',
        jobTitle: 'Install job',
        jobHint: 'New sidebars and panels appear after a page reload.',
        jobDone: 'ok',
        failedWord: 'failed',
        skipped: 'skipped',
        queued: 'queued',
        running: 'installing',
        close: 'Dismiss',
        sourceError: 'Fetch failed',
        accounts: 'Accounts',
        refreshed: 'Refreshed',
        summary: '{ok} ok · {fail} failed · {skip} skipped',
        scanHint: 'Fetch all three cloud lists again',
        dataNote:
          'Rules: market matches by owner, npm by maintainer with a dsh field, GitHub by package.json; installed means a bundle in this profile.',
      },
    }
    const cloudText = () => CLOUD_COPY[lang] || CLOUD_COPY.zh


    // — 模块 store —
    const state = { snap: null, loading: true, error: null, filter: 'all', view: 'local' }
    const subs = new Set()
    let inflight = null
    let retryTimer = null

    function emit() {
      for (const fn of Array.from(subs)) {
        try {
          fn()
        } catch (err) {
          console.error('[my-plugins] subscriber failed', err)
        }
      }
    }

    function refresh(force) {
      if (inflight) return inflight
      inflight = (async () => {
        try {
          const qs = force ? '?force=1' : ''
          const res = await fetch(`${BASE}/scan.json${qs}`, { cache: 'no-store' })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.json()
          state.snap = data && Array.isArray(data.plugins) ? data : null
          state.error = data && data.error ? String(data.error) : null
          if (!state.snap) state.error = 'bad payload'
        } catch (err) {
          state.error = String((err && err.message) || err)
        } finally {
          state.loading = false
          inflight = null
          emit()
          scheduleRetry()
        }
      })()
      return inflight
    }

    // 注册表还没抓完时，过几秒自己再来一次
    function scheduleRetry() {
      if (retryTimer) {
        clearTimeout(retryTimer)
        retryTimer = null
      }
      const snap = state.snap
      if (!snap) return
      const pending =
        snap.refreshing ||
        ['market', 'github', 'npm'].some((k) => snap[k] && snap[k].status !== 'ready')
      if (!pending) return
      retryTimer = setTimeout(() => {
        retryTimer = null
        refresh(false)
      }, 4000)
    }

    function useStore() {
      const [, force] = React.useReducer((n) => n + 1, 0)
      React.useEffect(() => {
        subs.add(force)
        return () => subs.delete(force)
      }, [])
      return state
    }

    // — 云端拉取视图的 store（跟插件清单互不干扰） —
    const cloud = { snap: null, loading: true, error: null, tab: 'missing', job: null }
    if (typeof window !== 'undefined' && window.__MY_PLUGINS_TEST__) window.__cloudDebug = cloud
    const cloudSubs = new Set()
    let cloudInflight = null
    let cloudScanTimer = null
    let cloudJobTimer = null

    function cloudEmit() {
      for (const fn of Array.from(cloudSubs)) {
        try {
          fn()
        } catch (err) {
          console.error('[my-plugins] cloud subscriber failed', err)
        }
      }
      // 插件清单里的下载量/星数也来自这份快照，到了要让清单跟着重画
      emit()
    }

    function cloudScheduleRetry() {
      if (cloudScanTimer) {
        clearTimeout(cloudScanTimer)
        cloudScanTimer = null
      }
      if (!cloud.snap || !cloud.snap.refreshing) return
      cloudScanTimer = setTimeout(() => {
        cloudScanTimer = null
        cloudRefresh(false)
      }, 2500)
    }

    function cloudRefresh(force) {
      if (cloudInflight) return cloudInflight
      cloudInflight = (async () => {
        try {
          const qs = force ? '?force=1' : ''
          const res = await fetch(`${BASE}/cloud/scan.json${qs}`, { cache: 'no-store' })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.json()
          if (data && Array.isArray(data.items)) {
            cloud.snap = data
            cloud.error = null
          } else {
            cloud.error = 'bad payload'
          }
        } catch (err) {
          cloud.error = String((err && err.message) || err)
        } finally {
          cloud.loading = false
          cloudInflight = null
          cloudEmit()
          cloudScheduleRetry()
        }
      })()
      return cloudInflight
    }

    function cloudPollJob(id) {
      if (cloudJobTimer) {
        clearTimeout(cloudJobTimer)
        cloudJobTimer = null
      }
      fetch(`${BASE}/cloud/job.json?id=${encodeURIComponent(id)}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          if (!data || !data.ok || !data.job) throw new Error((data && data.error) || '任务不存在')
          cloud.job = data.job
          cloudEmit()
          if (data.job.done) {
            setTimeout(() => cloudRefresh(false), 500)
          } else {
            cloudJobTimer = setTimeout(() => cloudPollJob(id), 900)
          }
        })
        .catch((err) => {
          cloud.error = String((err && err.message) || err)
          cloudEmit()
        })
    }

    function cloudInstall(keys) {
      if (!keys || !keys.length) return
      cloud.error = null
      fetch(`${BASE}/cloud/install.json`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ keys }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (!data || !data.ok) throw new Error((data && data.error) || '启动安装失败')
          cloud.job = { id: data.job.id, done: false, items: data.job.items, total: data.job.items.length }
          cloudEmit()
          cloudPollJob(data.job.id)
        })
        .catch((err) => {
          cloud.error = String((err && err.message) || err)
          cloudEmit()
        })
    }

    function dismissCloudJob() {
      if (cloudJobTimer) {
        clearTimeout(cloudJobTimer)
        cloudJobTimer = null
      }
      cloud.job = null
      cloudEmit()
    }

    function useCloudStore() {
      const [, force] = React.useReducer((n) => n + 1, 0)
      React.useEffect(() => {
        cloudSubs.add(force)
        return () => cloudSubs.delete(force)
      }, [])
      return cloud
    }

    function injectStyle() {
      const mono =
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
      let el = document.getElementById(STYLE_ID)
      if (!el) {
        el = document.createElement('style')
        el.id = STYLE_ID
        document.head.appendChild(el)
      }
      el.textContent = `:root{--mp-mono:${mono}}` + CSS
    }

    function fmtTime(iso) {
      if (!iso) return ''
      try {
        const d = new Date(iso)
        const pad = (n) => String(n).padStart(2, '0')
        return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
      } catch {
        return ''
      }
    }

    // 让人一眼判断数据新不新，而不是只看一个时间戳
    function fmtAgo(iso) {
      if (!iso) return ''
      const diff = Date.now() - new Date(iso).getTime()
      if (!Number.isFinite(diff) || diff < 0) return ''
      const min = Math.floor(diff / 60000)
      const en = lang === 'en'
      if (min < 1) return en ? 'just now' : '刚刚'
      if (min < 60) return en ? `${min} min ago` : `${min} 分钟前`
      const hour = Math.floor(min / 60)
      if (hour < 24) return en ? `${hour} h ago` : `${hour} 小时前`
      const day = Math.floor(hour / 24)
      return en ? `${day} d ago` : `${day} 天前`
    }

    function fmtNum(value) {
      const n = Number(value)
      if (!Number.isFinite(n) || n < 0) return '—'
      if (n < 1000) return String(Math.round(n))
      return `${(n / 1000).toFixed(1)}k`
    }

    // 插件清单里的条目按包名去云端快照里找同一份数据（下载量、星数）
    function cloudEntryFor(name) {
      const snap = cloud.snap
      if (!snap || !Array.isArray(snap.items)) return null
      const target = String(name || '').toLowerCase()
      const targetBare = target.replace(/^@[^/]+\//, '')
      return (
        snap.items.find((item) => {
          const value = String(item.pkgName || item.name || '').toLowerCase()
          return value === target || value.replace(/^@[^/]+\//, '') === targetBare
        }) || null
      )
    }

    function cloudBadges(p) {
      const entry = cloudEntryFor(p && (p.key || p.name))
      if (!entry) return []
      const out = []
      const npm = entry.channels && entry.channels.npm
      const github = entry.channels && entry.channels.github
      const market = entry.channels && entry.channels.market
      if (npm) {
        if (npm.downloadsState === 'ok' && typeof npm.downloads === 'number') {
          out.push(`${lang === 'en' ? 'npm weekly ↓' : 'npm 周下载'} ${fmtNum(npm.downloads)}`)
        } else if (npm.downloadsState === 'pending') {
          out.push(lang === 'en' ? 'npm weekly stats pending' : 'npm 周下载待统计')
        }
      }
      if (github && typeof github.stars === 'number') out.push(`GitHub ★ ${fmtNum(github.stars)}`)
      if (market && typeof market.stars === 'number') {
        out.push(`${lang === 'en' ? 'market ★' : '商城 ★'} ${fmtNum(market.stars)}`)
      }
      return out
    }

    function kindLabel(p) {
      const name = String(p.key || '')
      if (/(panel|workbench|sidebar)/.test(name)) return lang === 'en' ? 'panel' : '面板'
      if (/^(doc-|documents?)/.test(name)) return lang === 'en' ? 'docs' : '文档'
      if (/(style|prompt|polish|voice|xhs)/.test(name)) return lang === 'en' ? 'prompt' : '提示词'
      if (/(price|life|memo|daily)/.test(name)) return lang === 'en' ? 'life' : '日常'
      if (p.kinds && p.kinds.client) return lang === 'en' ? 'ui' : '界面'
      return lang === 'en' ? 'tools' : '工具'
    }

    function githubView(p) {
      const c = tr()
      const g = p.github || { status: 'none' }
      if (g.status === 'pushed' && g.repo) {
        const sub =
          g.via === 'probe'
            ? c.probed
            : g.commit
              ? `commit ${g.commit}`
              : c.pushed
        return { tone: 'ok', main: `${g.repo.owner}/${g.repo.name}`, sub }
      }
      if (g.status === 'foreign' && g.repo) {
        return { tone: 'warn', main: `${g.repo.owner}/${g.repo.name}`, sub: c.notYours }
      }
      if (g.status === 'init-only') return { tone: 'warn', main: c.initOnly, sub: c.noRemote }
      return { tone: 'off', main: c.notPushed, sub: c.noRepo }
    }

    function marketView(p) {
      const c = tr()
      const m = p.market || { status: 'unknown' }
      if (m.status === 'listed') {
        return {
          tone: 'ok',
          main: `${c.listed} · ${m.added || '—'}`,
          sub: typeof m.stars === 'number' && m.stars > 0 ? `★ ${m.stars}` : c.collected,
        }
      }
      if (m.status === 'taken') {
        return { tone: 'warn', main: c.takenWarn, sub: `${c.heldBy} ${m.owner || '?'}` }
      }
      if (m.status === 'unknown') return { tone: 'off', main: c.unknown, sub: c.refreshing }
      return { tone: 'off', main: c.absent, sub: c.waitPr }
    }

    function npmView(p) {
      const c = tr()
      const n = p.npm || {}
      if (n.published === true) {
        const via = (n.via || []).includes('maintainer') ? c.byMaintainer : `${n.versions || 1} 版`
        return { tone: 'ok', main: `v${n.latest || '?'}`, sub: via }
      }
      if (n.published === 'taken') {
        return { tone: 'warn', main: c.takenWarn, sub: `${c.heldBy} ${n.foreignOwner || '?'}` }
      }
      if (n.published === false) return { tone: 'off', main: c.npmOff, sub: c.npmOptional }
      return { tone: 'off', main: c.unknown, sub: n.error ? 'error' : c.refreshing }
    }

    function nextSteps(p) {
      const steps = []
      if (!p.github || p.github.status !== 'pushed') {
        steps.push(
          lang === 'en'
            ? 'Create the GitHub repo and push this source tree there.'
            : '先在 GitHub 建仓库，把这份源码推上去。',
        )
      }
      if (!p.market || p.market.status !== 'listed') {
        steps.push(
          lang === 'en'
            ? 'Fork awesome-dsh-plugin and add one YAML entry under data/plugins/, then open a PR.'
            : 'fork awesome-dsh-plugin，在 data/plugins/ 下加一个条目 YAML，提 PR。',
        )
      }
      if (p.npm && p.npm.published === false && p.market && p.market.status === 'listed') {
        steps.push(
          lang === 'en'
            ? 'Optionally publish to npm so `dsh plugin add <name>` works without GitHub.'
            : '可选：发到 npm，别人就能用 dsh plugin add <包名> 直装。',
        )
      }
      return steps
    }

    function Channel(props) {
      const c = tr()
      return h(
        'div',
        { className: `mp-chan${props.view.tone === 'ok' ? ' is-ok' : props.view.tone === 'warn' ? ' is-warn' : ''}` },
        h('div', { className: 'mp-chan-h' }, h('em', null), props.label),
        h('div', { className: 'mp-chan-m', title: props.view.main }, props.view.main),
        h('div', { className: 'mp-chan-s', title: props.view.sub }, props.view.sub || ' '),
      )
    }

    function Item(props) {
      const p = props.plugin
      const c = tr()
      const g = githubView(p)
      const m = marketView(p)
      const n = npmView(p)
      const archived = isArchived(p)
      const steps = archived ? [] : nextSteps(p)
      const links = []
      if (p.github && p.github.repo) links.push({ href: p.github.repo.url, label: c.repoLink })
      if (p.market && p.market.page) links.push({ href: p.market.page, label: c.pageLink })
      else if (p.market && p.market.url) links.push({ href: p.market.url, label: c.pageLink })
      if (p.npm && p.npm.published === true && p.npm.pkg) {
        links.push({ href: `https://www.npmjs.com/package/${encodeURIComponent(p.npm.pkg)}`, label: c.npmLink })
      }
      const sourceDir = p.rootDirs && p.rootDirs.length ? p.rootDirs[0] : ''
      const badges = cloudBadges(p)

      const why = []
      if (archived) {
        const w = archiveWhy(p)
        if (!w.installed) why.push(c.whyInstalled)
        if (!w.github) why.push(c.whyNoGithub)
        if (!w.market) why.push(c.whyNoMarket)
        if (!w.npm) why.push(c.whyNoNpm)
      }

      return h(
        'div',
        { className: 'mp-item' + (archived ? ' is-archived' : '') },
        h(
          'div',
          { className: 'mp-row' },
          h('span', { className: 'mp-num' }, NUMERALS[props.index] || `${props.index + 1}`),
          h('span', { className: 'mp-name' }, p.key || p.name),
          p.version
            ? h(
                'span',
                { className: 'mp-ver', title: (p.versions || [p.version]).join(' / ') },
                `v${p.version}${p.versions && p.versions.length > 1 ? ` +${p.versions.length - 1}` : ''}`,
              )
            : null,
          p.sync && (p.sync.state === 'local-ahead' || p.sync.state === 'cloud-ahead')
            ? h(
                'span',
                {
                  className: 'mp-tag',
                  style: { color: 'var(--mp-warn)', borderColor: 'var(--mp-line-2)' },
                  title: p.sync.cloud ? `v${p.sync.local} → v${p.sync.cloud}` : '',
                },
                p.sync.state === 'local-ahead'
                  ? lang === 'en'
                    ? 'local ahead'
                    : '本机超前'
                  : lang === 'en'
                    ? 'cloud ahead'
                    : '云端超前',
              )
            : null,
          h('span', { className: 'mp-tag' }, kindLabel(p)),
          h(
            'span',
            { className: 'mp-state' + (p.installed && p.installed.installed && !archived ? '' : ' is-off') },
            h('span', { className: 'mp-dot' }),
            archived ? c.archived : p.installed && p.installed.installed ? c.installed : c.notInstalled,
          ),
        ),
        p.description ? h('p', { className: 'mp-desc', title: p.description }, p.description) : null,
        h(
          'div',
          { className: 'mp-chans' },
          h(Channel, { label: c.chGithub, view: g }),
          h(Channel, { label: c.chMarket, view: m }),
          h(Channel, { label: c.chNpm, view: n }),
        ),
        badges.length
          ? h('div', { className: 'mp-cloud-local' }, `${lang === 'en' ? 'Cloud stats' : '云端数据'}：${badges.join(' · ')}`)
          : null,
        why.length
          ? h('div', { className: 'mp-why' }, `${c.whyTitle}：${why.join(' · ')}`)
          : null,
        steps.length
          ? h(
              'div',
              { className: 'mp-next' },
              h('div', { className: 'mp-next-h' }, c.next),
              h('ul', null, steps.map((s, i) => h('li', { key: i }, s))),
            )
          : null,
        h(
          'div',
          { className: 'mp-meta' },
          sourceDir ? h('span', { className: 'mp-path', title: sourceDir }, `${c.path} ${sourceDir}`) : null,
          p.dist && p.dist.length
            ? h('span', { className: 'mp-path' }, p.dist.map((d) => d.file).join(' · '))
            : null,
          links.length
            ? h(
                'span',
                { className: 'mp-links' },
                links.map((l) => h('a', { key: l.href, href: l.href, target: '_blank', rel: 'noreferrer' }, l.label)),
              )
            : null,
        ),
      )
    }

    function Pipeline(props) {
      const c = tr()
      const sample = props.sample || 'my-plugin'
      return h(
        'details',
        { className: 'mp-pipe' },
        h('summary', null, c.pipeTitle, h('span', { style: { marginLeft: 'auto', color: 'var(--mp-ink-2)' } }, '›')),
        h(
          'div',
          { className: 'mp-pipe-b' },
          h(
            'div',
            { className: 'mp-step' },
            h('span', { className: 'mp-step-n' }, '1'),
            h(
              'div',
              { className: 'mp-step-b' },
              h('div', { className: 'mp-step-t' }, c.step1t),
              h('div', { className: 'mp-step-d' }, c.step1d),
              h(
                'div',
                { className: 'mp-code' },
                `cd <插件目录>\ngit init -b main\ngit remote add origin https://github.com/<你的账号>/${sample}.git\ngh repo create <你的账号>/${sample} --public --source=. --push`,
              ),
            ),
          ),
          h(
            'div',
            { className: 'mp-step' },
            h('span', { className: 'mp-step-n' }, '2'),
            h(
              'div',
              { className: 'mp-step-b' },
              h('div', { className: 'mp-step-t' }, c.step2t),
              h('div', { className: 'mp-step-d' }, c.step2d),
              h(
                'div',
                { className: 'mp-code' },
                `gh repo fork awesome-dsh-plugin/awesome-dsh-plugin --clone\n# 新增 data/plugins/<你的账号>/<插件名>.yml\n# 内容：url / name / category / description(en,zh)\ngh pr create --repo awesome-dsh-plugin/awesome-dsh-plugin`,
              ),
            ),
          ),
          h(
            'div',
            { className: 'mp-step' },
            h('span', { className: 'mp-step-n' }, '3'),
            h(
              'div',
              { className: 'mp-step-b' },
              h('div', { className: 'mp-step-t' }, c.step3t),
              h('div', { className: 'mp-step-d' }, c.step3d),
              h('div', { className: 'mp-code' }, `npm publish --access public`),
            ),
          ),
          h('div', { className: 'mp-note' }, c.note),
        ),
      )
    }

    // 回收站判定：本机没装、而且 GitHub / 商城 / npm 三条通道全空 → 按废弃处理
    // Host 会直接给 archived 字段；万一宿主还是旧版没这个字段，这里按同样口径自己算一遍。
    function isArchived(p) {
      if (typeof p.archived === 'boolean') return p.archived
      const g = p.github && p.github.status === 'pushed'
      const m = p.market && p.market.status === 'listed'
      const n = p.npm && p.npm.published === true
      const installed = Boolean(p.installed && p.installed.installed)
      return !installed && !g && !m && !n
    }

    function archiveWhy(p) {
      if (p.archiveWhy && typeof p.archiveWhy === 'object') return p.archiveWhy
      return {
        installed: Boolean(p.installed && p.installed.installed),
        github: Boolean(p.github && p.github.status === 'pushed'),
        market: Boolean(p.market && p.market.status === 'listed'),
        npm: Boolean(p.npm && p.npm.published === true),
      }
    }

    function matches(p, filter) {
      const archived = isArchived(p)
      if (filter === 'archive') return archived
      // 回收站里的插件默认不出现在其它任何视图里
      if (archived) return false
      if (filter === 'all') return true
      if (filter === 'local') {
        const g = p.github && p.github.status === 'pushed'
        const m = p.market && p.market.status === 'listed'
        const n = p.npm && p.npm.published === true
        return !g && !m && !n
      }
      if (filter === 'github') return Boolean(p.github && p.github.status === 'pushed')
      if (filter === 'market') return Boolean(p.market && p.market.status === 'listed')
      if (filter === 'npm') return Boolean(p.npm && p.npm.published === true)
      return true
    }

    /**
     * 批量发布：先勾选要发的插件，再选「一键三平台」或「仅 GitHub」。
     * 每个插件仍单独过一遍脱敏审核，被拦下的只算它自己失败，不影响其它插件。
     */
    function BatchPublisher(props) {
      const { plugins, c } = props
      const [selected, setSelected] = React.useState({})
      const [otp, setOtp] = React.useState('')
      const [cat, setCat] = React.useState('workflow')
      const [busy, setBusy] = React.useState('')
      const [audits, setAudits] = React.useState({})
      const [batch, setBatch] = React.useState(null)
      const [err, setErr] = React.useState('')

      const chosen = plugins.filter((p) => selected[p.key]).map((p) => p.key)

      function toggle(name) {
        setSelected((prev) => ({ ...prev, [name]: !prev[name] }))
      }
      function pickAll() {
        const next = {}
        for (const p of plugins) next[p.key] = true
        setSelected(next)
      }
      function pickNone() {
        setSelected({})
      }
      // 只勾「还有通道没补齐」的，省得手动挑
      function pickTodo() {
        const next = {}
        for (const p of plugins) {
          const g = p.github && p.github.status === 'pushed'
          const m = p.market && p.market.status === 'listed'
          const n = p.npm && p.npm.published === true
          if (!g || !m || !n) next[p.key] = true
        }
        setSelected(next)
      }

      async function auditSelected() {
        if (!chosen.length) {
          setErr('先勾选要审核的插件')
          return
        }
        setBusy('audit')
        setErr('')
        const next = { ...audits }
        try {
          for (const name of chosen) {
            const res = await fetch(`${BASE}/audit.json?key=${encodeURIComponent(name)}`, { cache: 'no-store' })
            const body = await res.json()
            if (body && body.ok && body.report) next[name] = body.report
          }
          setAudits(next)
        } catch (e) {
          setErr(String((e && e.message) || e))
        } finally {
          setBusy('')
        }
      }

      async function go(all) {
        if (!chosen.length) {
          setErr('先勾选要发布的插件')
          return
        }
        setBusy(all ? 'all' : 'gh')
        setErr('')
        setBatch(null)
        try {
          const res = await fetch(`${BASE}/publish-batch.json`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              keys: chosen,
              otp,
              category: cat,
              skipNpm: !all,
              skipGithub: false,
              skipMarket: !all,
            }),
          })
          const body = await res.json()
          if (!body || !body.ok) throw new Error((body && body.error) || `HTTP ${res.status}`)
          setBatch(body.batch)
          refresh(true)
        } catch (e) {
          setErr(String((e && e.message) || e))
        } finally {
          setBusy('')
        }
      }

      const inputStyle = {
        height: '28px',
        padding: '0 9px',
        borderRadius: '8px',
        border: '1px solid var(--mp-line)',
        background: 'var(--mp-surface)',
        color: 'var(--mp-ink)',
        fontSize: '12px',
        fontFamily: 'inherit',
      }

      function chans(p) {
        const g = p.github && p.github.status === 'pushed'
        const m = p.market && p.market.status === 'listed'
        const n = p.npm && p.npm.published === true
        return h(
          'span',
          { className: 'mp-pick-ch' },
          h('i', { className: g ? 'on' : '', title: 'GitHub' }, 'G'),
          h('i', { className: m ? 'on' : '', title: 'market' }, 'M'),
          h('i', { className: n ? 'on' : '', title: 'npm' }, 'N'),
        )
      }

      return h(
        'div',
        null,
        h(
          'div',
          { className: 'mp-filters', style: { alignItems: 'center' } },
          h('span', { className: 'mp-chip', style: { cursor: 'default' } }, `${c.pubTitle} ${chosen.length}/${plugins.length}`),
          h('button', { type: 'button', className: 'mp-chip', onClick: pickAll }, c.pubPickAll),
          h('button', { type: 'button', className: 'mp-chip', onClick: pickNone }, c.pubPickNone),
          h('button', { type: 'button', className: 'mp-chip', onClick: pickTodo }, c.pubPickTodo),
          h('button', { type: 'button', className: 'mp-chip', disabled: Boolean(busy), onClick: auditSelected }, busy === 'audit' ? c.pubAuditing : c.pubAudit),
        ),
        h(
          'div',
          { className: 'mp-picks' },
          plugins.length === 0
            ? h('div', { className: 'mp-pick' }, '没有可发布的插件')
            : plugins.map((p) =>
                h(
                  'label',
                  { key: p.key, className: 'mp-pick' },
                  h('input', {
                    type: 'checkbox',
                    checked: Boolean(selected[p.key]),
                    onChange: () => toggle(p.key),
                  }),
                  h('span', { className: 'mp-pick-name' }, p.key),
                  h('span', { className: 'mp-pick-v' }, `v${p.version || '?'}`),
                  chans(p),
                  audits[p.key]
                    ? h(
                        'span',
                        { className: 'mp-pick-a ' + (audits[p.key].blocked ? 'bad' : 'good') },
                        audits[p.key].blocked ? `${c.pubBlocked} ${audits[p.key].blockTotal || 0}` : c.pubAuditPass,
                      )
                    : null,
                ),
              ),
        ),
        h(
          'div',
          { className: 'mp-filters', style: { alignItems: 'center', marginTop: '12px' } },
          h('input', {
            value: otp,
            onChange: (e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)),
            placeholder: c.pubOtpHint,
            inputMode: 'numeric',
            style: { ...inputStyle, width: '200px' },
          }),
          h('input', {
            value: cat,
            onChange: (e) => setCat(e.target.value.replace(/[^a-z0-9-]/gi, '').slice(0, 20)),
            placeholder: c.pubMarketCat,
            title: c.pubMarketCat,
            style: { ...inputStyle, width: '110px' },
          }),
          h(
            'button',
            { type: 'button', className: 'mp-ghost', disabled: Boolean(busy) || !chosen.length, onClick: () => go(true) },
            busy === 'all' ? c.pubBusy : c.pubBoth,
          ),
          h(
            'button',
            { type: 'button', className: 'mp-chip', disabled: Boolean(busy) || !chosen.length, onClick: () => go(false) },
            busy === 'gh' ? c.pubBusy : c.pubGithub,
          ),
        ),
        err ? h('div', { className: 'mp-err' }, `${c.failed}：${err}`) : null,
        batch
          ? h(
              'div',
              { className: 'mp-arch-note' },
              h(
                'div',
                null,
                h('b', null, `${c.pubBatchDone} ${batch.okCount}/${batch.total}`),
                batch.blockedCount ? ` ｜ ${c.pubAuditFail} ${batch.blockedCount}` : '',
              ),
              (batch.results || []).map((r, i) =>
                h(
                  'div',
                  {
                    key: r.key + i,
                    style: {
                      marginTop: '3px',
                      fontFamily: 'var(--mp-mono)',
                      fontSize: '11.5px',
                      color: r.allOk ? 'var(--mp-ok)' : r.blocked ? 'var(--mp-err)' : 'var(--mp-warn)',
                    },
                  },
                  `${r.key} ${r.blocked ? `${c.pubBlocked} ${r.audit && r.audit.blockTotal ? r.audit.blockTotal : 0}` : r.allOk ? '✓' : '部分失败'}`,
                  r.error ? ` · ${r.error}` : '',
                ),
              ),
            )
          : null,
      )
    }

    // — 云端拉取视图 —

    // 版本不一致提示条：本机版本和云端（npm / GitHub release / 商城）对不上时置顶显示，
    // 每条给两个动作里该有的那一个——本机超前的可以上传，云端超前的可以拉取。
    function SyncBanner(props) {
      const rows = props.rows || []
      const [busy, setBusy] = React.useState('')
      const [note, setNote] = React.useState(null)
      const en = lang === 'en'
      if (!rows.length) return null

      async function post(url, body) {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          cache: 'no-store',
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || data.ok === false) throw new Error(data.error || data.message || `HTTP ${res.status}`)
        return data
      }

      function pull(row) {
        setBusy(`pull:${row.key}`)
        setNote(null)
        post(`${BASE}/install.json`, { key: row.key, pkg: row.depName || row.key, version: row.cloud })
          .then((data) => {
            setNote({
              tone: 'ok',
              text: `${row.key} ${en ? 'installed' : '已装'} ${data.version || row.cloud}${data.message ? ` · ${data.message}` : ''}`,
            })
            return refresh(true)
          })
          .catch((err) => setNote({ tone: 'err', text: `${row.key} ${en ? 'pull failed' : '拉取失败'}：${err.message}` }))
          .finally(() => setBusy(''))
      }

      function push(row) {
        setBusy(`push:${row.key}`)
        setNote(null)
        post(`${BASE}/publish.json`, { key: row.key })
          .then((data) => {
            const failing = (data.channels || []).filter((x) => !x.ok).map((x) => x.name)
            setNote({
              tone: failing.length ? 'err' : 'ok',
              text: failing.length
                ? `${row.key} ${en ? 'failed on' : '部分通道失败'}：${failing.join(' / ')}`
                : `${row.key} ${en ? 'published' : '已发布'} v${row.local}`,
            })
            return refresh(true)
          })
          .catch((err) => setNote({ tone: 'err', text: `${row.key} ${en ? 'upload failed' : '上传失败'}：${err.message}` }))
          .finally(() => setBusy(''))
      }

      return h(
        'div',
        { className: 'mp-cov mp-sync' },
        h(
          'div',
          { className: 'mp-cov-row' },
          h('span', { className: 'mp-cov-t' }, en ? 'Version mismatch ' : '版本不一致 ', h('b', null, rows.length)),
          h('span', { className: 'mp-cov-note' }, en ? 'local vs cloud' : '本机 vs 云端'),
        ),
        h(
          'ul',
          { className: 'mp-sync-list' },
          rows.map((row) =>
            h(
              'li',
              { key: row.key, className: 'mp-sync-item' },
              h('span', { className: 'mp-sync-name', title: row.key }, row.key),
              h('span', { className: 'mp-sync-ver' }, `v${row.local || '?'}`),
              h('span', { className: 'mp-sync-arrow' }, row.state === 'local-ahead' ? '→' : '←'),
              h('span', { className: 'mp-sync-ver is-cloud' }, `v${row.cloud || '?'}`),
              h('span', { className: 'mp-sync-src' }, row.source || ''),
              h(
                'span',
                { className: 'mp-sync-act' },
                row.state === 'cloud-ahead'
                  ? h(
                      'button',
                      { type: 'button', className: 'mp-ghost', disabled: Boolean(busy), onClick: () => pull(row) },
                      busy === `pull:${row.key}` ? '…' : en ? 'Pull cloud' : '拉取云端',
                    )
                  : h(
                      'button',
                      { type: 'button', className: 'mp-ghost', disabled: Boolean(busy), onClick: () => push(row) },
                      busy === `push:${row.key}` ? '…' : en ? 'Upload local' : '上传本机',
                    ),
              ),
            ),
          ),
        ),
        note ? h('div', { className: note.tone === 'ok' ? 'mp-note is-ok' : 'mp-note is-err' }, note.text) : null,
      )
    }

    function ViewTabs() {
      const cc = cloudText()
      const view = state.view
      const pick = (next) => {
        state.view = next
        emit()
      }
      return h(
        'div',
        { className: 'mp-views' },
        h(
          'button',
          { type: 'button', className: 'mp-view' + (view === 'local' ? ' is-on' : ''), onClick: () => pick('local') },
          cc.viewLocal,
        ),
        h(
          'button',
          { type: 'button', className: 'mp-view' + (view === 'cloud' ? ' is-on' : ''), onClick: () => pick('cloud') },
          cc.viewCloud,
        ),
      )
    }

    function cloudStateLabel(item) {
      const cc = cloudText()
      if (item.state === 'missing') return { text: cc.notInstalled, tone: 'is-warn' }
      if (item.state === 'outdated') return { text: `${cc.outdatedLocal} v${item.cloudVersion}`, tone: 'is-gold' }
      if (item.local && item.local.kind === 'link') return { text: cc.linked, tone: 'is-ok' }
      return { text: cc.installedLocal, tone: 'is-ok' }
    }

    function CloudSources() {
      const cc = cloudText()
      const sources = (cloud.snap && cloud.snap.sources) || {}
      const rows = [
        { key: 'market', label: cc.chMarket },
        { key: 'npm', label: cc.chNpm },
        { key: 'github', label: cc.chGithub },
      ]
      return h(
        'div',
        { className: 'mp-sources' },
        rows.map((row) => {
          const source = sources[row.key] || {}
          const isError = source.status === 'error'
          const count = Number(source.count || 0)
          return h(
            'div',
            {
              key: row.key,
              className: 'mp-src' + (isError ? ' is-err' : ''),
              title: isError ? source.error || cc.sourceError : '',
            },
            h('em', null),
            row.label,
            h('b', null, isError ? cc.sourceError : count),
          )
        }),
      )
    }

    function CloudJob() {
      const cc = cloudText()
      const job = cloud.job
      if (!job) return null
      const total = job.total || (job.items && job.items.length) || 0
      const finished = (job.items || []).filter(
        (entry) => entry.status === 'done' || entry.status === 'failed' || entry.status === 'skip',
      ).length
      const percent = total ? Math.round((finished / total) * 100) : 0
      const summary = (cc.summary || '')
        .replace('{ok}', job.doneCount || 0)
        .replace('{fail}', job.failedCount || 0)
        .replace('{skip}', job.skippedCount || 0)
      return h(
        'div',
        { className: 'mp-job' },
        h(
          'div',
          { className: 'mp-job-h' },
          `${cc.jobTitle} · ${finished}/${total}`,
          h(
            'span',
            null,
            job.done
              ? `${summary}${job.finishedAt ? ` · ${fmtAgo(new Date(job.finishedAt).toISOString())}` : ''}`
              : cc.installing,
          ),
          job.done
            ? h('button', { type: 'button', className: 'mp-ghost', onClick: dismissCloudJob }, cc.close)
            : null,
        ),
        h('div', { className: 'mp-bar' }, h('i', { style: { width: `${percent}%` } })),
        (job.items || []).map((entry) => {
          const status =
            entry.status === 'done'
              ? { icon: '✓', tone: 'is-ok', text: cc.jobDone }
              : entry.status === 'failed'
                ? { icon: '✕', tone: 'is-fail', text: cc.failedWord }
                : entry.status === 'skip'
                  ? { icon: '–', tone: '', text: cc.skipped }
                  : entry.status === 'running'
                    ? { icon: '◌', tone: 'is-run', text: cc.running }
                    : { icon: '·', tone: '', text: cc.queued }
          return h(
            'div',
            { key: entry.key, className: `mp-jrow ${status.tone}` },
            h('em', null, status.icon),
            h('b', null, entry.name),
            h('span', null, `${status.text}${entry.message ? ` · ${entry.message}` : ''}`),
          )
        }),
        job.done && (job.doneCount || 0) > 0
          ? h(
              'div',
              { className: 'mp-act' },
              h('button', { type: 'button', className: 'mp-primary', onClick: () => location.reload() }, cc.refreshPage),
              h('span', { className: 'mp-cloud-local' }, cc.jobHint),
            )
          : null,
      )
    }

    function CloudItem(props) {
      const cc = cloudText()
      const item = props.item
      const label = cloudStateLabel(item)
      const channels = item.channels || {}
      const market = channels.market
      const npm = channels.npm
      const github = channels.github
      const local = item.local
      let localLine = cc.notInstalled
      let localTone = 'is-warn'
      if (local) {
        localLine = `本机 v${local.version || '—'} · ${local.kind === 'link' ? cc.linked : cc.installedLocal}`
        localTone = 'is-ok'
        if (item.state === 'outdated') {
          localLine += ` → 云端 v${item.cloudVersion}`
          localTone = 'is-warn'
        }
      }
      const actionable = item.state === 'missing' || item.state === 'outdated'
      const busy = Boolean(cloud.job && !cloud.job.done) || Boolean(cloud.snap && cloud.snap.refreshing)
      const marketValue = market
        ? `${market.version ? `v${market.version}` : cc.chMarket}${typeof market.stars === 'number' ? ` · ★${fmtNum(market.stars)}` : ''}`
        : ''
      const npmValue = npm
        ? `v${npm.version || '—'}${
            npm.downloadsState === 'ok' && typeof npm.downloads === 'number'
              ? ` · ↓${fmtNum(npm.downloads)}/周`
              : npm.downloadsState === 'pending'
                ? lang === 'en'
                  ? ' · ↓pending'
                  : ' · ↓待统计'
                : ''
          }`
        : ''
      const githubValue = github
        ? `${github.version ? `v${github.version}` : github.repo}${typeof github.stars === 'number' ? ` · ★${fmtNum(github.stars)}` : ''}`
        : ''
      const channel = (channelLabel, value, title) =>
        h(
          'div',
          { className: `mp-chan${value ? ' is-ok' : ''}` },
          h('div', { className: 'mp-chan-h' }, h('em', null), channelLabel),
          h('div', { className: 'mp-chan-m', title: title || value || '' }, value || '—'),
        )
      return h(
        'div',
        { className: `mp-item${item.state === 'missing' ? ' is-missing' : ''}` },
        h(
          'div',
          { className: 'mp-row' },
          h('span', { className: 'mp-name' }, item.name),
          h('span', { className: 'mp-ver' }, `v${item.cloudVersion || '—'}`),
          h('span', { className: `mp-state ${label.tone}` }, h('em', null), label.text),
        ),
        item.description ? h('p', { className: 'mp-desc' }, item.description) : null,
        h(
          'div',
          { className: 'mp-chans' },
          channel(cc.chMarket, marketValue, market && market.page),
          channel(cc.chNpm, npmValue, npm && npm.url),
          channel(cc.chGithub, githubValue, github && github.url),
        ),
        h('div', { className: `mp-cloud-local ${localTone}` }, localLine),
        h(
          'div',
          { className: 'mp-act' },
          actionable
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'mp-primary',
                  disabled: busy,
                  onClick: () => cloudInstall([item.key]),
                },
                item.state === 'outdated' ? cc.update : cc.install,
              )
            : h('span', { className: 'mp-state is-ok' }, h('em', null), cc.done),
          h(
            'div',
            { className: 'mp-links' },
            item.urls && item.urls.repo
              ? h('a', { href: item.urls.repo, target: '_blank', rel: 'noreferrer' }, 'repo ↗')
              : null,
            npm && npm.url
              ? h('a', { href: npm.url, target: '_blank', rel: 'noreferrer' }, 'npm ↗')
              : null,
            market && market.page
              ? h('a', { href: market.page, target: '_blank', rel: 'noreferrer' }, 'market ↗')
              : null,
          ),
        ),
      )
    }

    function CloudView() {
      const cc = cloudText()
      const c = tr()
      const snap = useCloudStore()

      React.useEffect(() => {
        injectStyle()
        cloudRefresh(false)
      }, [])

      const data = snap.snap
      const items = data && Array.isArray(data.items) ? data.items : []
      const stats = (data && data.stats) || { cloud: 0, installed: 0, missing: 0, linked: 0, outdated: 0 }
      const busy = Boolean(data && data.refreshing)
      const jobRunning = Boolean(snap.job && !snap.job.done)
      const tab = cloud.tab
      const groups = {
        missing: items.filter((item) => item.state === 'missing'),
        updates: items.filter((item) => item.state === 'outdated'),
        done: items.filter((item) => item.installed),
      }
      const tabs = [
        { id: 'missing', label: cc.tabMissing, count: groups.missing.length },
        { id: 'updates', label: cc.tabUpdates, count: groups.updates.length },
        { id: 'done', label: cc.tabDone, count: groups.done.length },
      ]
      const shown = groups[tab] || groups.missing
      const totalDownloads = items.reduce(
        (sum, item) => sum + Number((item.channels && item.channels.npm && item.channels.npm.downloads) || 0),
        0,
      )
      const totalStars = items.reduce(
        (sum, item) => sum + Number((item.channels && item.channels.github && item.channels.github.stars) || 0),
        0,
      )
      const pendingDownloads = items.filter(
        (item) => item.channels && item.channels.npm && item.channels.npm.downloadsState === 'pending',
      ).length

      return h(
        'div',
        { className: 'mp-root' },
        h(
          'div',
          { className: 'mp-head' },
          h('span', { className: 'mp-title' }, c.title),
          h('span', { className: 'mp-build' }, BUILD),
          h(ViewTabs, null),
          h(
            'span',
            { className: 'mp-upd' },
            data && data.fetchedAt
              ? `${cc.refreshed} ${fmtTime(new Date(data.fetchedAt).toISOString())}${busy ? ` · ${cc.scanning}` : ''}`
              : busy
                ? cc.scanning
                : '',
          ),
          h(
            'button',
            { type: 'button', className: 'mp-ghost', disabled: busy, title: cc.scanHint, onClick: () => cloudRefresh(true) },
            busy ? cc.scanning : cc.refresh,
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'mp-primary',
              disabled: busy || jobRunning || !groups.missing.length,
              onClick: () => cloudInstall(groups.missing.map((item) => item.key)),
            },
            groups.missing.length ? `${cc.installMissing} ${groups.missing.length}` : cc.installMissing,
          ),
        ),
        h(
          'div',
          { className: 'mp-scroll' },
          h(
            'div',
            { className: 'mp-wrap' },
            snap.error ? h('div', { className: 'mp-err' }, `${cc.failed}：${snap.error}`) : null,
            h(CloudJob, null),
            snap.loading && !data
              ? h('div', { className: 'mp-empty' }, h('div', { className: 'mp-empty-t' }, cc.loading))
              : !data
                ? h(
                    'div',
                    { className: 'mp-empty' },
                    h('div', { className: 'mp-empty-t' }, cc.emptyCloud),
                    h('div', { className: 'mp-empty-s' }, cc.emptyCloudHint),
                  )
                : h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'mp-stats' },
                      h(
                        'div',
                        { className: 'mp-stat' },
                        h('div', { className: 'mp-stat-v' }, stats.cloud),
                        h('div', { className: 'mp-stat-l' }, cc.cloud),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat' },
                        h('div', { className: 'mp-stat-v' }, stats.missing),
                        h('div', { className: 'mp-stat-l' }, cc.missing),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, stats.installed, h('i', null, `/ ${stats.cloud}`)),
                        h('div', { className: 'mp-stat-l' }, cc.done),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat' },
                        h('div', { className: 'mp-stat-v' }, stats.outdated),
                        h('div', { className: 'mp-stat-l' }, cc.updates),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, fmtNum(totalDownloads)),
                        h('div', { className: 'mp-stat-l' }, cc.downloads),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, fmtNum(totalStars)),
                        h('div', { className: 'mp-stat-l' }, cc.stars),
                      ),
                    ),
                    h(CloudSources, null),
                    items.length === 0
                      ? h(
                          'div',
                          { className: 'mp-empty' },
                          h('div', { className: 'mp-empty-t' }, cc.emptyCloud),
                          h('div', { className: 'mp-empty-s' }, cc.emptyCloudHint),
                        )
                      : h(
                          React.Fragment,
                          null,
                          h(
                            'div',
                            { className: 'mp-filters' },
                            tabs.map((entry) =>
                              h(
                                'button',
                                {
                                  key: entry.id,
                                  type: 'button',
                                  className: 'mp-chip' + (tab === entry.id ? ' is-on' : ''),
                                  onClick: () => {
                                    cloud.tab = entry.id
                                    cloudEmit()
                                  },
                                },
                                `${entry.label} ${entry.count}`,
                              ),
                            ),
                          ),
                          groups.updates.length && tab === 'updates'
                            ? h(
                                'div',
                                { className: 'mp-act', style: { marginBottom: '14px' } },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'mp-primary',
                                    disabled: busy || jobRunning,
                                    onClick: () => cloudInstall(groups.updates.map((item) => item.key)),
                                  },
                                  `${cc.update} ${groups.updates.length}`,
                                ),
                              )
                            : null,
                          shown.length === 0
                            ? h(
                                'div',
                                { className: 'mp-empty' },
                                h(
                                  'div',
                                  { className: 'mp-empty-t' },
                                  tab === 'missing'
                                    ? cc.emptyMissing
                                    : tab === 'updates'
                                      ? cc.emptyUpdates
                                      : cc.emptyDone,
                                ),
                                h(
                                  'div',
                                  { className: 'mp-empty-s' },
                                  tab === 'missing'
                                    ? cc.emptyMissingHint
                                    : tab === 'updates'
                                      ? cc.emptyUpdatesHint
                                      : cc.emptyCloudHint,
                                ),
                              )
                            : shown.map((item) => h(CloudItem, { key: item.key, item })),
                        ),
                    data.config
                      ? h(
                          'div',
                          { className: 'mp-note' },
                          `${cc.dataNote} ${cc.accounts}：GitHub ${(data.config.githubAccounts || []).join('、')} · npm ${(data.config.npmMaintainers || []).join('、')} · ${cc.chMarket} ${(data.config.marketOwners || []).join('、')}${
                            pendingDownloads ? ` ${(cc.pendingNote || '').replace('{n}', pendingDownloads)}` : ''
                          }`,
                        )
                      : null,
                  ),
          ),
        ),
      )
    }

    function Panel() {
      const snap = useStore()
      const c = tr()
      const [busy, setBusy] = React.useState(false)

      React.useEffect(() => {
        injectStyle()
      }, [])

      if (state.view === 'cloud') return h(CloudView)

      const data = snap.snap
      const plugins = data && Array.isArray(data.plugins) ? data.plugins : []
      const stats = (data && data.stats) || { total: 0, onGithub: 0, onMarket: 0, onNpm: 0, allThree: 0, localOnly: 0, installed: 0 }
      const filter = state.filter
      const shown = plugins.filter((p) => matches(p, filter))

      const active = plugins.filter((p) => !isArchived(p))
      const counts = {
        all: active.length,
        local: active.filter((p) => matches(p, 'local')).length,
        github: active.filter((p) => matches(p, 'github')).length,
        market: active.filter((p) => matches(p, 'market')).length,
        npm: active.filter((p) => matches(p, 'npm')).length,
        archive: plugins.filter((p) => isArchived(p)).length,
      }
      const chips = [
        { id: 'all', label: `${c.filterAll} ${counts.all}` },
        { id: 'local', label: `${c.filterLocal} ${counts.local}` },
        { id: 'github', label: `${c.filterGithub} ${counts.github}` },
        { id: 'market', label: `${c.filterMarket} ${counts.market}` },
        { id: 'npm', label: `${c.filterNpm} ${counts.npm}` },
        { id: 'archive', label: `${c.filterArchive} ${counts.archive}` },
      ]

      function rescan() {
        setBusy(true)
        fetch(`${BASE}/refresh.json`, { cache: 'no-store' })
          .catch(() => {})
          .finally(() => {
            setTimeout(() => {
              refresh(true).finally(() => setBusy(false))
            }, 1200)
          })
      }

      const pct = stats.total ? Math.round((stats.allThree / stats.total) * 100) : 0
      const vs = (data && data.versionSync) || { localAhead: [], cloudAhead: [] }
      const syncRows = [
        ...(vs.cloudAhead || []).map((r) => ({ ...r, state: 'cloud-ahead' })),
        ...(vs.localAhead || []).map((r) => ({ ...r, state: 'local-ahead' })),
      ]
      const sample = (plugins.find((p) => p.github && p.github.status !== 'pushed') || plugins[0] || {}).key || 'my-plugin'

      return h(
        'div',
        { className: 'mp-root' },
        h(
          'div',
          { className: 'mp-head' },
          h('span', { className: 'mp-title' }, c.title),
          h('span', { className: 'mp-build' }, BUILD),
          h(ViewTabs, null),
          h(
            'span',
            { className: 'mp-upd' },
            data && data.market && data.market.fetchedAt
              ? `${lang === 'en' ? 'data' : '数据'} ${fmtTime(data.market.fetchedAt)} · ${fmtAgo(data.market.fetchedAt)}${data.refreshing ? ` · ${c.refreshing}` : ''}`
              : data
                ? c.refreshing
                : '',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'mp-ghost',
              disabled: busy,
              title: c.refreshHint,
              onClick: rescan,
            },
            busy ? c.scanning : c.refresh,
          ),
        ),
        h(
          'div',
          { className: 'mp-scroll' },
          h(
            'div',
            { className: 'mp-wrap' },
            snap.error ? h('div', { className: 'mp-err' }, `${c.failed}：${snap.error}`) : null,
            snap.loading
              ? h('div', { className: 'mp-empty' }, h('div', { className: 'mp-empty-t' }, c.loading))
              : plugins.length === 0
                ? h(
                    'div',
                    { className: 'mp-empty' },
                    h('div', { className: 'mp-empty-t' }, c.empty),
                    h('div', { className: 'mp-empty-s' }, c.emptyHint),
                  )
                : h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'mp-stats' },
                      h(
                        'div',
                        { className: 'mp-stat' },
                        h('div', { className: 'mp-stat-v' }, stats.total),
                        h('div', { className: 'mp-stat-l' }, c.total),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, stats.onGithub, h('i', null, `/ ${stats.total}`)),
                        h('div', { className: 'mp-stat-l' }, c.github),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, stats.onMarket, h('i', null, `/ ${stats.total}`)),
                        h('div', { className: 'mp-stat-l' }, c.market),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat is-gold' },
                        h('div', { className: 'mp-stat-v' }, stats.onNpm, h('i', null, `/ ${stats.total}`)),
                        h('div', { className: 'mp-stat-l' }, c.chNpm),
                      ),
                      h(
                        'div',
                        { className: 'mp-stat' },
                        h('div', { className: 'mp-stat-v' }, stats.allThree, h('i', null, `/ ${stats.total}`)),
                        h('div', { className: 'mp-stat-l' }, c.allThree),
                      ),
                    ),
                    h(SyncBanner, { rows: syncRows }),
                    h(
                      'div',
                      { className: 'mp-cov' },
                      h(
                        'div',
                        { className: 'mp-cov-row' },
                        h('span', { className: 'mp-cov-t' }, c.coverage, ' ', h('b', null, `${pct}%`)),
                        h(
                          'span',
                          { className: 'mp-cov-note' },
                          `${counts.all} ${c.statActive} · ${counts.archive} ${c.filterArchive}`,
                        ),
                      ),
                      h(
                        'div',
                        { className: 'mp-bar' },
                        h('i', { style: { width: `${pct}%` } }),
                        h('b', { style: { width: `${100 - pct}%` } }),
                      ),
                    ),
                    h(BatchPublisher, { plugins: active, c }),
                    h(
                      'div',
                      { className: 'mp-filters' },
                      chips.map((ch) =>
                        h(
                          'button',
                          {
                            key: ch.id,
                            type: 'button',
                            className:
                              'mp-chip' +
                              (filter === ch.id ? ' is-on' : '') +
                              (ch.id === 'archive' ? ' is-archive' : ''),
                            onClick: () => {
                              state.filter = ch.id
                              emit()
                            },
                          },
                          ch.label,
                        ),
                      ),
                    ),
                    filter === 'archive'
                      ? h(
                          'div',
                          { className: 'mp-arch-note' },
                          h('b', null, c.filterArchive),
                          '：',
                          c.archiveHint,
                        )
                      : null,
                    shown.length === 0
                      ? h(
                          'div',
                          { className: 'mp-empty' },
                          h('div', { className: 'mp-empty-t' }, lang === 'en' ? 'Nothing in this filter' : '这个筛选下没有插件'),
                        )
                      : shown.map((p, i) => h(Item, { key: p.key || i, plugin: p, index: i })),
                    h(Pipeline, { sample }),
                  ),
          ),
        ),
      )
    }

    function PanelIcon(props) {
      useStore()
      const size = (props && props.size) || 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('rect', { x: 4.5, y: 4.5, width: 15, height: 15, rx: 3.4 }),
        h('rect', { x: 7.5, y: 2.6, width: 9, height: 3.6, rx: 1.6 }),
        h('path', { d: 'M8 10.5h8M8 13.75h8M8 17h4.6' }),
      )
    }

    function apply(ctx) {
      injectStyle()
      refresh(false)
      cloudRefresh(false)

      ctx.effect(() => ctx.timer.interval(() => refresh(false), 60_000))
      ctx.effect(() => {
        const onVisible = () => {
          if (document.visibilityState === 'visible') refresh(false)
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
      })
      ctx.effect(() => {
        const onLocale = (snap) => {
          lang = /^en/i.test((snap && snap.active) || '') ? 'en' : 'zh'
        }
        onLocale(ctx.locale && ctx.locale.getSnapshot ? ctx.locale.getSnapshot() : null)
        return ctx.on('locale/change', onLocale)
      })
      ctx.effect(() => () => {
        if (retryTimer) clearTimeout(retryTimer)
        if (cloudScanTimer) clearTimeout(cloudScanTimer)
        if (cloudJobTimer) clearTimeout(cloudJobTimer)
      })

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL, order: 5, label: () => tr().title },
          PanelIcon,
        ),
      )
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL }, Panel))
    }

    exports.isPlugin = true
    exports.inject = ['slots', 'timer', 'locale']
    exports.apply = apply
    return module.exports
  },
})
