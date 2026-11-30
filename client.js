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
    const BUILD = '1.1.0'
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
        pubTitle: '同步发布',
        pubOtpHint: 'npm 6 位动态码（只发 GitHub 可留空）',
        pubBoth: '双通道发布',
        pubGithub: '仅 GitHub',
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
        pubOtpHint: 'npm 6-digit code (empty for GitHub only)',
        pubBoth: 'Both channels',
        pubGithub: 'GitHub only',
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

    // — 模块 store —
    const state = { snap: null, loading: true, error: null, filter: 'all' }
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
     * 双通道发布：npm 与 GitHub 同一时刻起跑，谁先完成谁就是此刻的生效通道。
     * 发布是本机副作用（真的推 tag、真的发包），所以按钮前必须先有验证码。
     */
    function Publisher(props) {
      const { plugins, c } = props
      const first = plugins.find((p) => p.github && p.github.status === 'pushed') || plugins[0] || {}
      const [key, setKey] = React.useState(first.key || '')
      const [otp, setOtp] = React.useState('')
      const [busy, setBusy] = React.useState('')
      const [entry, setEntry] = React.useState(null)
      const [err, setErr] = React.useState('')

      React.useEffect(() => {
        if (!key && plugins[0]) setKey(plugins[0].key)
      }, [plugins, key])

      async function go(skipNpm) {
        setBusy(skipNpm ? 'gh' : 'both')
        setErr('')
        setEntry(null)
        try {
          const res = await fetch(`${BASE}/publish.json`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ key, otp, skipNpm }),
          })
          const body = await res.json()
          if (!body || !body.ok) throw new Error((body && body.error) || `HTTP ${res.status}`)
          setEntry(body.entry)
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
      const secs = (ms) => (typeof ms === 'number' ? `${Math.max(1, Math.round(ms / 1000))}s` : '—')

      return h(
        'div',
        null,
        h(
          'div',
          { className: 'mp-filters', style: { alignItems: 'center' } },
          h('span', { className: 'mp-chip', style: { cursor: 'default' } }, c.pubTitle),
          h(
            'select',
            { value: key, onChange: (e) => setKey(e.target.value), style: { ...inputStyle, maxWidth: '220px' } },
            plugins.map((p) => h('option', { key: p.key, value: p.key }, `${p.key} v${p.version || '?'}`)),
          ),
          h('input', {
            value: otp,
            onChange: (e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)),
            placeholder: c.pubOtpHint,
            inputMode: 'numeric',
            style: { ...inputStyle, width: '210px' },
          }),
          h(
            'button',
            { type: 'button', className: 'mp-ghost', disabled: Boolean(busy), onClick: () => go(false) },
            busy === 'both' ? c.pubBusy : c.pubBoth,
          ),
          h(
            'button',
            { type: 'button', className: 'mp-chip', disabled: Boolean(busy), onClick: () => go(true) },
            busy === 'gh' ? c.pubBusy : c.pubGithub,
          ),
        ),
        err ? h('div', { className: 'mp-err' }, `${c.failed}：${err}`) : null,
        entry
          ? h(
              'div',
              { className: 'mp-arch-note' },
              h('b', null, entry.package),
              ` ｜ npm ${entry.npm && !entry.npm.skipped ? (entry.npm.ok ? '✓' : '✗') + ' ' + secs(entry.npm.ms) : '跳过'}`,
              ` ｜ GitHub ${entry.github && !entry.github.skipped ? (entry.github.ok ? '✓' : '✗') + ' ' + secs(entry.github.ms) : '跳过'}`,
              ` ｜ ${c.pubWinner}：${entry.winner || '—'}`,
            )
          : null,
      )
    }

    function Panel() {
      const snap = useStore()
      const c = tr()
      const [busy, setBusy] = React.useState(false)

      React.useEffect(() => {
        injectStyle()
      }, [])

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
      const sample = (plugins.find((p) => p.github && p.github.status !== 'pushed') || plugins[0] || {}).key || 'my-plugin'

      return h(
        'div',
        { className: 'mp-root' },
        h(
          'div',
          { className: 'mp-head' },
          h('span', { className: 'mp-title' }, c.title),
          h('span', { className: 'mp-build' }, BUILD),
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
                    h(Publisher, { plugins: active, c }),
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
