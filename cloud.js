// 「我的插件」里的云端拉取半边
// 跟「插件清单」共用一份账号配置：商城 owner / npm maintainer / GitHub 登录名。
// 三个源抓回来按包名合并，跟本机已装 bundle 对账，缺的排队安装。
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'

const MAX_INSTALL_PER_JOB = 20
const MAX_NPM_CANDIDATES = 80
const KEEP_JOBS = 20
const DEFAULT_NPM = ['zching_chen_']
const DEFAULT_MARKET_INDEXES = ['https://awesome-dsh-plugin.com/plugins.json']

function bare(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^@[^/]+\//, '')
}

function same(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJson(file, value) {
  try {
    mkdirSync(join(file, '..'), { recursive: true })
    const tmp = `${file}.tmp`
    writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
    renameSync(tmp, file)
    return true
  } catch {
    return false
  }
}

function clip(text, max = 300) {
  const value = String(text || '').trim()
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function versionParts(value) {
  return String(value || '')
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .filter(Boolean)
    .map((piece) => (/^\d+$/.test(piece) ? Number(piece) : piece))
}

function cmpVersion(a, b) {
  if (!a || !b) return 0
  const left = versionParts(a)
  const right = versionParts(b)
  const total = Math.max(left.length, right.length)
  for (let i = 0; i < total; i += 1) {
    const x = left[i]
    const y = right[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (typeof x === 'number' && typeof y === 'number') {
      if (x !== y) return x < y ? -1 : 1
    } else {
      const xs = String(x)
      const ys = String(y)
      if (xs !== ys) return xs < ys ? -1 : 1
    }
  }
  return 0
}

function extractSpec(command) {
  const match = String(command || '').match(/\badd\s+(.+?)\s*$/)
  return match ? match[1].replace(/^['"]|['"]$/g, '').trim() : ''
}

function repoOf(value) {
  if (!value) return null
  let url = typeof value === 'string' ? value : value.url
  if (!url) return null
  url = String(url)
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/\.git$/, '')
  const match = url.match(/github\.com[/:]([^/]+)\/([^/#?]+)/i)
  return match ? `${match[1]}/${match[2]}` : null
}

function isDshPlugin(pkg) {
  if (!pkg || typeof pkg !== 'object') return false
  const dsh = pkg.dsh
  return Boolean(dsh && typeof dsh === 'object' && (dsh.bundle || dsh.client))
}

async function getJson(url, options = {}) {
  const { headers = {}, timeoutMs = 15000 } = options
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'dsh-my-plugins/1.2',
      ...headers,
    },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    const error = new Error(`HTTP ${response.status}${body ? ` · ${clip(body, 120)}` : ''}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

function profileDir() {
  return process.env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop')
}

function githubToken() {
  if (githubToken.cached !== undefined) return githubToken.cached
  githubToken.cached = null
  try {
    const result = spawnSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      timeout: 8000,
      windowsHide: true,
    })
    if (result && result.status === 0) {
      const token = String(result.stdout || '').trim()
      if (token) githubToken.cached = token
    }
  } catch {
    // 没有 gh 或没登录时退回匿名请求
  }
  return githubToken.cached
}

async function fetchRepoPackage(repo, token) {
  const rawUrl = `https://raw.githubusercontent.com/${repo.full_name}/${encodeURIComponent(repo.default_branch)}/package.json`
  try {
    const response = await fetch(rawUrl, { signal: AbortSignal.timeout(12000) })
    if (response.ok) return response.json()
  } catch {
    // 落到下面的 API 分支
  }
  if (!token) return null
  try {
    const body = await getJson(
      `https://api.github.com/repos/${repo.full_name}/contents/package.json?ref=${encodeURIComponent(repo.default_branch)}`,
      { headers: { authorization: `Bearer ${token}` } },
    )
    if (body && body.content) {
      return JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
    }
  } catch {
    // 不是插件或没有 package.json
  }
  return null
}

async function fetchGithub(accounts) {
  const token = githubToken()
  const headers = token ? { authorization: `Bearer ${token}` } : {}
  const plugins = []
  for (const login of accounts) {
    const repos = await getJson(
      `https://api.github.com/users/${encodeURIComponent(login)}/repos?per_page=100&sort=updated&type=owner`,
      { headers, timeoutMs: 20000 },
    )
    if (!Array.isArray(repos)) throw new Error('GitHub 返回的不是仓库列表')
    for (const repo of repos) {
      if (!repo || repo.archived || repo.fork) continue
      const pkg = await fetchRepoPackage(repo, token)
      if (!isDshPlugin(pkg)) continue
      plugins.push({
        name: String(pkg.name || repo.name),
        version: String(pkg.version || ''),
        description: typeof pkg.description === 'string' ? pkg.description : '',
        repo: repo.full_name,
        branch: repo.default_branch || 'main',
        url: repo.html_url || `https://github.com/${repo.full_name}`,
        stars: Number(repo.stargazers_count || 0),
        updatedAt: repo.pushed_at || '',
      })
    }
  }
  return plugins
}

async function fetchNpm(users) {
  const candidates = new Map()
  for (const user of users) {
    const data = await getJson(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(`maintainer:${user}`)}&size=250`,
      { timeoutMs: 20000 },
    )
    for (const object of data.objects || []) {
      const pkg = object && object.package
      if (!pkg || !pkg.name) continue
      candidates.set(pkg.name, pkg)
    }
  }
  const plugins = []
  for (const name of Array.from(candidates.keys()).slice(0, MAX_NPM_CANDIDATES)) {
    const seed = candidates.get(name) || {}
    try {
      const doc = await getJson(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
        timeoutMs: 15000,
      })
      const latest = (doc['dist-tags'] && doc['dist-tags'].latest) || seed.version
      const versionDoc = (doc.versions && doc.versions[latest]) || {}
      if (!isDshPlugin(versionDoc)) continue
      let downloads = null
      let downloadsState = 'error'
      try {
        const stat = await getJson(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(name)}`, {
          timeoutMs: 10000,
        })
        downloads = Number(stat.downloads || 0)
        downloadsState = 'ok'
      } catch (err) {
        // npm 对新发布的包有 1–3 天统计延迟，这段窗口内官方接口返回 404：不是 0，是还没统计
        if (err && err.status === 404) downloadsState = 'pending'
      }
      plugins.push({
        name,
        version: String(latest || ''),
        description:
          typeof versionDoc.description === 'string' ? versionDoc.description : seed.description || '',
        repository: repoOf(versionDoc.repository) || repoOf(seed.links && seed.links.repository),
        url: `https://www.npmjs.com/package/${name}`,
        downloads,
        downloadsState,
      })
    } catch {
      // 单个包读不到不影响其它包
    }
  }
  return plugins
}

async function fetchMarket(indexes, owners) {
  const plugins = []
  for (const indexUrl of indexes) {
    const doc = await getJson(indexUrl, { timeoutMs: 30000 })
    const list = Array.isArray(doc.plugins) ? doc.plugins : Array.isArray(doc.items) ? doc.items : []
    for (const entry of list) {
      if (!entry || !entry.name) continue
      if (!owners.some((owner) => same(owner, entry.owner))) continue
      plugins.push({
        name: String(entry.name),
        owner: String(entry.owner || ''),
        version: String(entry.version || ''),
        npm: String(entry.npm || ''),
        url: String(entry.url || ''),
        page: String(entry.page || ''),
        install: String(entry.install || ''),
        category: String(entry.category || ''),
        description: entry.description ? entry.description.zh || entry.description.en || '' : '',
        stars: Number(entry.stars || 0),
      })
    }
  }
  return plugins
}

function buildCloud(parts) {
  const items = new Map()
  const repoKeys = new Map()

  const put = (key, seed) => {
    let item = items.get(key)
    if (!item) {
      item = {
        key,
        name: seed.name || key,
        pkgName: seed.pkgName || seed.name || key,
        version: '',
        description: '',
        channels: {},
        urls: {},
        spec: '',
        specSource: '',
      }
      items.set(key, item)
    }
    return item
  }

  for (const pkg of parts.npm || []) {
    const item = put(bare(pkg.name), { name: pkg.name, pkgName: pkg.name })
    item.channels.npm = {
      version: pkg.version,
      url: pkg.url,
      downloads: pkg.downloads,
      downloadsState: pkg.downloadsState,
    }
    if (!item.version) item.version = pkg.version
    if (!item.description) item.description = pkg.description
    if (pkg.repository) repoKeys.set(String(pkg.repository).toLowerCase(), item.key)
  }

  for (const repo of parts.github || []) {
    const item = put(bare(repo.name), { name: repo.name, pkgName: repo.name })
    item.channels.github = {
      repo: repo.repo,
      version: repo.version,
      url: repo.url,
      stars: repo.stars,
    }
    if (!item.version) item.version = repo.version
    if (!item.description) item.description = repo.description
    item.urls.repo = item.urls.repo || repo.url
    repoKeys.set(String(repo.repo).toLowerCase(), item.key)
  }

  for (const entry of parts.market || []) {
    const repoKey = entry.url
      ? String(entry.url)
          .replace(/^https?:\/\/github\.com\//i, '')
          .replace(/\.git$/i, '')
          .toLowerCase()
      : ''
    const key = (repoKey && repoKeys.get(repoKey)) || bare(entry.npm || entry.name)
    const item = put(key, { name: entry.npm || entry.name, pkgName: entry.npm || entry.name })
    item.channels.market = {
      version: entry.version,
      url: entry.url,
      page: entry.page,
      category: entry.category,
      stars: entry.stars,
    }
    if (!item.version) item.version = entry.version
    if (!item.description) item.description = entry.description
    item.urls.market = item.urls.market || entry.page
    if (entry.url) item.urls.repo = item.urls.repo || entry.url
    if (repoKey) repoKeys.set(repoKey, item.key)
    const spec = extractSpec(entry.install)
    if (spec) item.marketSpec = spec
  }

  const list = []
  for (const item of items.values()) {
    const npm = item.channels.npm
    const github = item.channels.github
    const marketSpec = item.marketSpec || ''
    delete item.marketSpec
    if (npm) {
      item.spec = item.pkgName
      item.specSource = 'npm'
    } else if (github && github.repo) {
      item.spec = `github:${github.repo}`
      item.specSource = 'github'
    } else if (marketSpec) {
      item.spec = marketSpec
      item.specSource = 'market'
    }
    if (!item.spec) continue
    item.description = clip(item.description, 400)
    list.push(item)
  }
  return list
}

function localKind(source) {
  const value = String(source || '')
  if (value.startsWith('link:')) return 'link'
  if (/^(github:|git\+|https?:)/.test(value)) return 'git'
  return 'registry'
}

async function readLocal(manager) {
  const bundles = await manager.listBundles()
  const list = []
  for (const bundle of bundles || []) {
    if (!bundle || !bundle.installed) continue
    if (bundle.availability === 'installation') continue
    list.push({
      name: bundle.name,
      version: bundle.version || '',
      source: String(bundle.source || ''),
      kind: localKind(bundle.source),
      enabled: Boolean(bundle.enabled),
      names: [bundle.name, ...((bundle.rows || []).map((row) => row.moduleName).filter(Boolean))],
    })
  }
  return list
}

function localIndex(list) {
  const byName = new Map()
  const byRepo = new Map()
  for (const entry of list) {
    for (const candidate of entry.names) {
      const full = String(candidate || '').toLowerCase()
      if (full) byName.set(full, entry)
      byName.set(bare(candidate), entry)
    }
    const source = entry.source || ''
    const repo = source.startsWith('github:')
      ? source.slice('github:'.length)
      : source.startsWith('git+') || source.startsWith('https:')
        ? repoOf(source)
        : null
    if (repo) byRepo.set(String(repo).toLowerCase(), entry)
  }
  return { byName, byRepo }
}

function decorate(item, index) {
  let hit = index.byName.get(String(item.pkgName || '').toLowerCase()) || index.byName.get(bare(item.pkgName))
  if (!hit) hit = index.byName.get(String(item.name || '').toLowerCase()) || index.byName.get(bare(item.name))
  if (!hit && item.channels.github && item.channels.github.repo) {
    hit = index.byRepo.get(String(item.channels.github.repo).toLowerCase())
  }
  const cloudVersion = item.version || (item.channels.npm && item.channels.npm.version) || ''
  let state = 'missing'
  if (hit) {
    state = hit.kind === 'link' ? 'linked' : 'installed'
    if (cloudVersion && hit.version && cmpVersion(cloudVersion, hit.version) > 0) state = 'outdated'
  }
  return {
    ...item,
    installed: Boolean(hit),
    local: hit || null,
    state,
    cloudVersion,
  }
}

function summarizeChange(change) {
  const error = change && change.error ? change.error : null
  return {
    changed: Boolean(change && change.changed),
    application: (change && change.application) || 'failed',
    target: (change && change.target) || '',
    version: (change && change.version) || '',
    bundle: (change && change.bundle) || '',
    warnings: (change && change.warnings) || [],
    pendingBuilds: (change && change.pendingBuilds) || [],
    diagnostic: error ? error.diagnostic || error.code || '' : '',
    output: clip(change && change.packageResult ? change.packageResult.output : '', 400),
  }
}

function failureMessage(change) {
  if (!change) return '安装没有返回结果'
  const error = change.error || {}
  const diagnostic = error.diagnostic || error.code || ''
  const output = change && change.packageResult && change.packageResult.output
  if (diagnostic) return diagnostic
  if (output) return clip(output.split('\n').slice(-4).join('\n'), 300)
  return `安装失败（${change.application || 'unknown'}）`
}

export function mountCloud(ctx, cfg) {
  const base = cfg.base || '/my-plugins/cloud'
  const cacheFile = join(profileDir(), 'my-plugins', 'cloud-cache.json')
  const npmMaintainers = (cfg.npmMaintainers && cfg.npmMaintainers.length ? cfg.npmMaintainers : DEFAULT_NPM).filter(Boolean)
  const marketOwners = (cfg.marketOwners || cfg.aliases || []).filter(Boolean)
  const githubAccounts = (cfg.githubAccounts || []).filter(Boolean)
  const marketIndexes = (cfg.marketIndexes || DEFAULT_MARKET_INDEXES).filter(Boolean)
  const cacheMinutes = Number.isFinite(cfg.cacheMinutes) && cfg.cacheMinutes > 0 ? cfg.cacheMinutes : 10
  const excludeKeys = (cfg.excludeKeys || []).map(bare)

  let cache = normalizeCache(readJson(cacheFile, null))
  let cloud = buildCloud(cache)
  let refreshing = false
  let lastError = ''
  let refreshedAt = cache.fetchedAt || 0
  const jobs = new Map()
  let activeJobId = ''

  function normalizeCache(value) {
    const baseValue = { fetchedAt: 0, sources: {}, npm: [], github: [], market: [] }
    if (!value || typeof value !== 'object') return baseValue
    return {
      fetchedAt: Number(value.fetchedAt || 0),
      sources: value.sources && typeof value.sources === 'object' ? value.sources : {},
      npm: Array.isArray(value.npm) ? value.npm : [],
      github: Array.isArray(value.github) ? value.github : [],
      market: Array.isArray(value.market) ? value.market : [],
    }
  }

  function setSource(name, result) {
    const now = Date.now()
    const previous = cache.sources[name] || {}
    if (result.status === 'fulfilled') {
      const value = Array.isArray(result.value) ? result.value : []
      cache[name] = value
      cache.sources[name] = { status: 'ready', error: '', fetchedAt: now, count: value.length }
    } else {
      cache.sources[name] = {
        status: 'error',
        error: String((result.reason && result.reason.message) || result.reason || '抓取失败'),
        fetchedAt: previous.fetchedAt || 0,
        count: (cache[name] || []).length,
      }
    }
  }

  async function runRefresh() {
    const settled = await Promise.allSettled([
      fetchNpm(npmMaintainers),
      fetchGithub(githubAccounts),
      fetchMarket(marketIndexes, marketOwners),
    ])
    setSource('npm', settled[0])
    setSource('github', settled[1])
    setSource('market', settled[2])
    cloud = buildCloud(cache)
    const anyReady = settled.some((result) => result.status === 'fulfilled')
    if (anyReady) {
      cache.fetchedAt = Date.now()
      refreshedAt = cache.fetchedAt
      lastError = ''
    } else {
      lastError = Object.keys(cache.sources)
        .map((name) => cache.sources[name].error)
        .filter(Boolean)
        .join('；')
    }
    writeJson(cacheFile, cache)
  }

  function kick(force) {
    if (refreshing) return false
    const age = Date.now() - (cache.fetchedAt || 0)
    if (!force && cache.fetchedAt && age < cacheMinutes * 60000) return false
    refreshing = true
    runRefresh()
      .catch((err) => {
        lastError = String((err && err.message) || err)
      })
      .finally(() => {
        refreshing = false
      })
    return true
  }

  function manager() {
    const found = ctx.get ? ctx.get('pluginManager') : ctx.pluginManager
    if (!found) throw new Error('插件管理器不可用，装不了')
    return found
  }

  async function snapshot() {
    let local = []
    let localError = ''
    try {
      local = await readLocal(manager())
    } catch (err) {
      localError = String((err && err.message) || err)
    }
    const index = localIndex(local)
    const items = cloud
      .filter((item) => !excludeKeys.includes(bare(item.pkgName)))
      .map((item) => decorate(item, index))
    return {
      ok: true,
      fetchedAt: refreshedAt,
      refreshing,
      error: lastError || localError,
      sources: cache.sources,
      local: { count: local.length, names: local.map((entry) => entry.name) },
      config: {
        githubAccounts,
        npmMaintainers,
        marketOwners,
      },
      items,
      stats: {
        cloud: items.length,
        installed: items.filter((item) => item.installed).length,
        missing: items.filter((item) => !item.installed).length,
        linked: items.filter((item) => item.local && item.local.kind === 'link').length,
        outdated: items.filter((item) => item.state === 'outdated').length,
      },
    }
  }

  async function startJob(keys) {
    if (activeJobId) {
      const active = jobs.get(activeJobId)
      if (active && !active.done) throw new Error('已有安装任务在跑，等它结束再试')
    }
    const wanted = Array.isArray(keys) ? Array.from(new Set(keys.map((key) => String(key)).filter(Boolean))) : []
    if (!wanted.length) throw new Error('没有选中要安装的插件')
    if (wanted.length > MAX_INSTALL_PER_JOB) throw new Error(`一次最多 ${MAX_INSTALL_PER_JOB} 个`)

    const current = await snapshot()
    const byKey = new Map(current.items.map((item) => [item.key, item]))
    const job = {
      id: `cp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      startedAt: Date.now(),
      done: false,
      finishedAt: 0,
      items: wanted.map((key) => {
        const item = byKey.get(key)
        return {
          key,
          name: item ? item.name : key,
          spec: item ? item.spec : '',
          state: item ? item.state : 'missing',
          status: 'queued',
          message: '',
          result: null,
          startedAt: 0,
          finishedAt: 0,
        }
      }),
    }
    jobs.set(job.id, job)
    activeJobId = job.id
    trimJobs()
    runJob(job).catch((err) => {
      job.done = true
      job.finishedAt = Date.now()
      job.error = String((err && err.message) || err)
    })
    return job
  }

  async function runJob(job) {
    for (const entry of job.items) {
      if (entry.status !== 'queued') continue
      if (!entry.spec) {
        entry.status = 'failed'
        entry.message = '云端没给出可用的安装地址'
        continue
      }
      if (entry.state === 'installed' || entry.state === 'linked') {
        entry.status = 'skip'
        entry.message = '本机已经装过'
        continue
      }
      entry.status = 'running'
      entry.startedAt = Date.now()
      try {
        const change = await manager().installBundle(entry.spec)
        entry.result = summarizeChange(change)
        const application = entry.result.application
        if (application === 'applied' || application === 'restart-required' || application === 'overridden') {
          entry.status = 'done'
          entry.message =
            application === 'restart-required'
              ? '已写入配置，重启 DSH 后生效'
              : application === 'overridden'
                ? '已安装，但被更高优先级的配置覆盖'
                : '已安装'
          if (entry.result.pendingBuilds.length) {
            entry.message += `（待批准构建脚本：${entry.result.pendingBuilds.join('、')}）`
          }
        } else {
          entry.status = 'failed'
          entry.message = failureMessage(change)
        }
      } catch (err) {
        entry.status = 'failed'
        entry.message = String((err && err.message) || err)
      }
      entry.finishedAt = Date.now()
    }
    job.done = true
    job.finishedAt = Date.now()
  }

  function trimJobs() {
    const ids = Array.from(jobs.keys())
    while (ids.length > KEEP_JOBS) {
      const oldest = ids.shift()
      const job = jobs.get(oldest)
      if (job && !job.done) continue
      jobs.delete(oldest)
    }
  }

  function readBody(req, limit = 64000) {
    return new Promise((resolve, reject) => {
      let raw = ''
      req.on('data', (chunk) => {
        raw += chunk
        if (raw.length > limit) {
          req.destroy()
          reject(new Error('请求体过大'))
        }
      })
      req.on('end', () => {
        try {
          resolve(JSON.parse(raw || '{}'))
        } catch {
          reject(new Error('请求体不是合法 JSON'))
        }
      })
      req.on('error', reject)
    })
  }

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: base,
      handler(req, res) {
        const url = new URL(req.url || '', 'http://localhost')
        const path = url.pathname
        const send = (status, body) => {
          try {
            res.writeHead(status, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            res.end(JSON.stringify(body))
          } catch {
            // 客户端已断开
          }
        }

        if (path === `${base}/scan.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            return send(405, { ok: false, error: 'method not allowed' })
          }
          kick(url.searchParams.get('force') === '1')
          snapshot()
            .then((result) => send(200, result))
            .catch((err) => send(500, { ok: false, error: String((err && err.message) || err) }))
          return
        }

        if (path === `${base}/refresh.json`) {
          const started = kick(true)
          return send(200, { ok: true, started, refreshing })
        }

        if (path === `${base}/install.json`) {
          if (req.method !== 'POST') return send(405, { ok: false, error: 'method not allowed' })
          readBody(req)
            .then((body) => startJob(body.keys))
            .then((job) =>
              send(200, {
                ok: true,
                job: {
                  id: job.id,
                  items: job.items.map((entry) => ({ key: entry.key, name: entry.name, status: entry.status })),
                },
              }),
            )
            .catch((err) => send(400, { ok: false, error: String((err && err.message) || err) }))
          return
        }

        if (path === `${base}/job.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            return send(405, { ok: false, error: 'method not allowed' })
          }
          const job = jobs.get(String(url.searchParams.get('id') || ''))
          if (!job) return send(404, { ok: false, error: '没有这个安装任务（进程重启后任务不保留）' })
          const done = job.items.filter((entry) => entry.status === 'done').length
          const failed = job.items.filter((entry) => entry.status === 'failed').length
          const skipped = job.items.filter((entry) => entry.status === 'skip').length
          const running = job.items.filter((entry) => entry.status === 'running').length
          return send(200, {
            ok: true,
            job: {
              id: job.id,
              startedAt: job.startedAt,
              done: job.done,
              finishedAt: job.finishedAt,
              total: job.items.length,
              doneCount: done,
              failedCount: failed,
              skippedCount: skipped,
              runningCount: running,
              error: job.error || '',
              items: job.items,
            },
          })
        }

        return send(404, { ok: false, error: 'not found' })
      },
    }),
  )

  kick(false)
}
