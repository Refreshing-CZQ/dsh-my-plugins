// 「我的插件」侧栏面板 · Host 半边
// 做三件事：
// 1. 扫本机几个插件源码根目录，认出所有自建插件包（package.json 带 dsh.bundle 或 dsh.client）
// 2. 逐条核对三条通道：GitHub（.git remote + 无 remote 时按账号名探测仓库）、DSH 插件市场（awesome-dsh-plugin 注册表）、npm（registry.npmjs.org，按 maintainer/author/repository 判断归属）
// 3. 结果做成只读路由 /my-plugins/scan.json 给浏览器端面板；三个数据源都带 TTL 缓存，刷新在后台跑，不阻塞首屏
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const name = 'my-plugins'
export const inject = ['webServer']

const BASE = '/my-plugins'
// 包目录：热重载时用来重新读自己的源码
const PKG_DIR = fileURLToPath(new URL('.', import.meta.url))
const MARKET_URL = 'https://awesome-dsh-plugin.com/plugins.json'
const GITHUB_URL = 'https://github.com'
const MAX_DEPTH = 3
const DEFAULT_ALIASES = ['Refreshing-CZQ', '木羽之风', 'zching_chen_']
const DEFAULT_GITHUB = ['Refreshing-CZQ']
const DEFAULT_EXCLUDE = []
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.verify',
  '.playwright-cli',
  'dist',
  'build',
  'out',
  'output',
  'tmp',
  'temp',
  'xhs-assets',
  'seedream-test',
  'asar-dump',
  'sessions-jsonl',
])

function profileDir() {
  return process.env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop')
}

function defaultRoots() {
  const home = homedir()
  return [join(home, 'Documents', 'DSH Plugins'), join(home, 'Documents', 'AI提效项目')]
}

function cacheDir() {
  const dir = join(profileDir(), 'my-plugins')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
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
    const tmp = `${file}.tmp`
    writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
    renameSync(tmp, file)
    return true
  } catch {
    return false
  }
}

function readText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

function norm(p) {
  return String(p || '')
    .replace(/\\/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase()
}

function same(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}

function hasAlias(aliases, value) {
  return aliases.some((a) => same(a, value))
}

function isPluginPackage(pkg) {
  if (!pkg || typeof pkg.name !== 'string' || !pkg.name) return false
  // 官方包（解包/探测用的临时副本）不算自建插件
  if (/^@deepseek-ai\//i.test(pkg.name)) return false
  const dsh = pkg.dsh
  if (!dsh || typeof dsh !== 'object') return false
  return Boolean(dsh.bundle || dsh.client)
}

// 包内的本地配置：改这个文件后点面板上的「重新扫描」就生效，不用重启进程
function readLocalConfig() {
  const cfg = readJson(join(PKG_DIR, 'config.local.json'), null)
  return cfg && typeof cfg === 'object' && !Array.isArray(cfg) ? cfg : {}
}

// —— 配置 ——

function resolveConfig(raw) {
  const cfg = raw && typeof raw === 'object' ? raw : {}
  const pick = (value) => (Array.isArray(value) ? value.map((s) => String(s).trim()).filter(Boolean) : [])
  const aliases = pick(cfg.authorAliases)
  const github = pick(cfg.githubAccounts)
  const roots = pick(cfg.roots)
  const hasExclude = Array.isArray(cfg.excludeKeys)
  const exclude = pick(cfg.excludeKeys).map((s) => s.toLowerCase())
  return {
    aliases: aliases.length ? aliases : DEFAULT_ALIASES,
    githubAccounts: github.length ? github : aliases.length ? aliases : DEFAULT_GITHUB,
    roots: roots.length ? roots : defaultRoots(),
    // 没配就不过滤（连面板自己一起统计）；配了就按配置来，允许显式写空数组
    excludeKeys: (hasExclude ? exclude : DEFAULT_EXCLUDE).map((s) => s.replace(/^@local\//, '')),
    cacheHours: Number.isFinite(cfg.cacheHours) && cfg.cacheHours > 0 ? cfg.cacheHours : 6,
  }
}

// —— 源码扫描 ——

function walkPlugins(dir, out, depth) {
  const pkgFile = join(dir, 'package.json')
  if (existsSync(pkgFile)) {
    const pkg = readJson(pkgFile, null)
    if (isPluginPackage(pkg)) out.push({ dir, pkg })
  }
  if (depth >= MAX_DEPTH) return
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    // 下划线/点开头的是临时目录（解包、探测、缓存），不算插件源码
    if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.') || entry.name.startsWith('_')) continue
    walkPlugins(join(dir, entry.name), out, depth + 1)
  }
}

function parseRepo(url) {
  if (!url) return null
  const s = String(url)
    .trim()
    .replace(/^git\+/, '')
    .replace(/^git@github\.com:/i, 'https://github.com/')
    .replace(/^ssh:\/\/git@github\.com\//i, 'https://github.com/')
  const m = s.match(/github\.com[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?(?:[#/].*)?\/?$/i)
  if (!m) return null
  const repo = m[2].replace(/\.git$/i, '')
  return { owner: m[1], name: repo, url: `https://github.com/${m[1]}/${repo}` }
}

function repoKey(url) {
  return String(url || '')
    .toLowerCase()
    .replace(/^git\+/, '')
    .replace(/^https?:\/\//, '')
    .replace(/^ssh:\/\/git@/, '')
    .replace(/^git@github\.com:/, 'github.com/')
    .replace(/\.git$/, '')
    .replace(/\/+$/, '')
}

function readGit(dir) {
  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) return null
  const cfg = readText(join(gitDir, 'config'))
  const urls = Array.from(cfg.matchAll(/^\s*url\s*=\s*(.+)$/gm)).map((m) => m[1].trim())
  const remote = urls.find((u) => /github\.com/i.test(u)) || urls[0] || ''
  let commit = ''
  const head = readText(join(gitDir, 'HEAD')).trim()
  if (head.startsWith('ref:')) {
    const ref = head.slice(4).trim()
    commit = readText(join(gitDir, ...ref.split('/'))).trim()
  } else if (head) {
    commit = head
  }
  return { remote, repo: parseRepo(remote), commit: commit.slice(0, 12) }
}

function readDist(dir) {
  try {
    return readdirSync(join(dir, 'dist')).filter((f) => /\.(tgz|tar\.gz)$/i.test(f))
  } catch {
    return []
  }
}

function readInstalled() {
  const file = join(profileDir(), 'package.json')
  const pkg = readJson(file, null) || {}
  const deps = pkg.dependencies && typeof pkg.dependencies === 'object' ? pkg.dependencies : {}
  const bundles = new Set(((pkg.dsh && pkg.dsh.profile && pkg.dsh.profile.bundles) || []).map(String))
  return { file, deps, bundles }
}

function variantOf(dir, pkg) {
  return {
    dir,
    name: pkg.name,
    version: typeof pkg.version === 'string' ? pkg.version : '',
    description: typeof pkg.description === 'string' ? pkg.description : '',
    client: Boolean(pkg.dsh && pkg.dsh.client),
    git: readGit(dir),
    dist: readDist(dir),
  }
}

function keyOf(pkgName) {
  return String(pkgName || '').replace(/^@local\//, '')
}

function scanPlugins(cfg) {
  const found = []
  for (const root of cfg.roots) {
    if (existsSync(root)) walkPlugins(root, found, 0)
  }
  const byKey = new Map()
  for (const { dir, pkg } of found) {
    const key = keyOf(pkg.name)
    const variant = variantOf(dir, pkg)
    const group = byKey.get(key)
    if (group) {
      if (!group.variants.some((v) => norm(v.dir) === norm(dir))) group.variants.push(variant)
    } else {
      byKey.set(key, { key, name: pkg.name, variants: [variant] })
    }
  }
  const exclude = new Set(cfg.excludeKeys)
  return Array.from(byKey.values()).filter((p) => !exclude.has(p.key.toLowerCase()))
}

// —— 三个数据源的缓存文件 ——

function marketCacheFile() {
  return join(cacheDir(), 'market-cache.json')
}

function npmCacheFile() {
  return join(cacheDir(), 'npm-cache.json')
}

function githubCacheFile() {
  return join(cacheDir(), 'github-cache.json')
}

function cacheStatus(file) {
  const cache = readJson(file, null)
  if (!cache || !cache.fetchedAt) return { status: 'missing', fetchedAt: null }
  return { status: 'ready', fetchedAt: cache.fetchedAt }
}

// —— GitHub ——

function localGithubOf(p, aliases) {
  for (const v of p.variants) {
    if (v.git && v.git.repo) {
      return {
        status: hasAlias(aliases, v.git.repo.owner) ? 'pushed' : 'foreign',
        via: 'remote',
        repo: v.git.repo,
        remote: v.git.remote,
        commit: v.git.commit,
      }
    }
  }
  for (const v of p.variants) {
    if (v.git) return { status: 'init-only', via: 'remote', repo: null, remote: v.git.remote, commit: v.git.commit }
  }
  return { status: 'none', via: 'remote', repo: null, remote: '', commit: '' }
}

function githubCandidates(p, cfg) {
  const out = []
  const push = (url) => {
    if (url && !out.includes(url)) out.push(url)
  }
  for (const account of cfg.githubAccounts) {
    push(`${GITHUB_URL}/${account}/${p.key}`)
    for (const v of p.variants) {
      const dirName = basename(v.dir)
      if (dirName && dirName !== p.key) push(`${GITHUB_URL}/${account}/${dirName}`)
    }
  }
  return out
}

async function probeGithub(plugins, cfg) {
  const now = new Date().toISOString()
  const map = {}
  for (const p of plugins) {
    const local = localGithubOf(p, cfg.aliases)
    if (local.status === 'pushed') {
      map[p.key] = { status: 'found', url: local.repo.url, via: 'remote', checkedAt: now }
      continue
    }
    let hit = ''
    let error = ''
    for (const url of githubCandidates(p, cfg)) {
      try {
        const res = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          headers: { 'user-agent': 'dsh-my-plugins', accept: 'text/html' },
        })
        if (res.status === 200) {
          hit = url
          break
        }
        if (res.status === 429) {
          error = 'rate limited'
          break
        }
      } catch (err) {
        error = String((err && err.message) || err)
      }
    }
    map[p.key] = { status: hit ? 'found' : 'absent', url: hit, via: 'guess', error, checkedAt: now }
  }
  const cache = { fetchedAt: now, accounts: cfg.githubAccounts, map }
  writeJson(githubCacheFile(), cache)
  return cache
}

function githubOf(p, cfg, probeCache) {
  const local = localGithubOf(p, cfg.aliases)
  if (local.status === 'pushed') return local
  const probeMap = probeCache && probeCache.map && typeof probeCache.map === 'object' ? probeCache.map : probeCache
  const probe = probeMap && typeof probeMap === 'object' ? probeMap[p.key] : null
  if (probe && probe.status === 'found' && probe.url) {
    const repo = parseRepo(probe.url)
    if (repo) {
      return { status: 'pushed', via: 'probe', repo, remote: local.remote || '', commit: local.commit || '' }
    }
  }
  return local
}

// —— 插件市场 ——

function catalogueKeys(plugins) {
  const keys = new Set()
  for (const p of plugins) {
    keys.add(String(p.key).toLowerCase())
    for (const v of p.variants) keys.add(keyOf(v.name).toLowerCase())
  }
  return Array.from(keys).filter((k) => k.length >= 4)
}

function trimEntry(e) {
  return {
    name: String(e.name || ''),
    owner: String(e.owner || ''),
    url: String(e.url || ''),
    page: String(e.page || ''),
    added: String(e.added || ''),
    version: e.version ? String(e.version) : '',
    stars: typeof e.stars === 'number' ? e.stars : null,
    npm: e.npm ? String(e.npm) : '',
    category: String(e.category || ''),
    install: String(e.install || ''),
  }
}

async function fetchMarket(plugins, cfg) {
  const res = await fetch(MARKET_URL, {
    headers: { 'user-agent': 'dsh-my-plugins', accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  const raw = Array.isArray(data) ? data : Array.isArray(data && data.plugins) ? data.plugins : []
  const keys = catalogueKeys(plugins)
  const mine = []
  const near = []
  for (const e of raw) {
    const owner = String((e && e.owner) || '')
    const ename = String((e && e.name) || '').toLowerCase()
    if (hasAlias(cfg.aliases, owner)) {
      mine.push(trimEntry(e))
      continue
    }
    if (keys.some((k) => ename === k || (k.length >= 6 && ename.includes(k)))) near.push(trimEntry(e))
  }
  const cache = {
    fetchedAt: new Date().toISOString(),
    source: MARKET_URL,
    total: raw.length,
    aliases: cfg.aliases,
    mine,
    near,
  }
  writeJson(marketCacheFile(), cache)
  return cache
}

function marketLookup(market, p, cfg) {
  if (!market || !Array.isArray(market.mine)) return { status: 'unknown' }
  const myRepo = p.github && p.github.repo ? repoKey(p.github.repo.url) : ''
  const names = new Set([p.name, ...p.variants.map((v) => v.name)].map((n) => String(n || '').toLowerCase()))
  const byRepo = myRepo ? market.mine.find((e) => repoKey(e.url) === myRepo) : null
  const byName = market.mine.find((e) => names.has(String(e.name || '').toLowerCase()))
  const hit = byRepo || byName
  if (hit) {
    return {
      status: 'listed',
      matchedBy: byRepo ? 'repo' : 'name',
      entry: hit,
      owner: hit.owner,
      ownerMine: hasAlias(cfg.aliases, hit.owner),
    }
  }
  const nearList = Array.isArray(market.near) ? market.near : []
  const near = nearList.find((e) => {
    const en = String(e.name || '').toLowerCase()
    return names.has(en) || Array.from(names).some((n) => n.length >= 6 && en.includes(n))
  })
  if (near) {
    return { status: 'taken', entry: near, owner: near.owner, ownerMine: hasAlias(cfg.aliases, near.owner) }
  }
  return { status: 'absent' }
}

// —— npm ——

async function fetchNpm(plugins, cfg) {
  const map = {}
  for (const p of plugins) {
    const publicNames = p.variants.map((v) => v.name).filter((n) => !n.startsWith('@local/'))
    const pkgName = publicNames[0] || p.key
    const checkedAt = new Date().toISOString()
    try {
      const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(pkgName)}`, {
        headers: { accept: 'application/json', 'user-agent': 'dsh-my-plugins' },
      })
      if (res.status === 404) {
        map[p.key] = { pkg: pkgName, published: false, checkedAt }
        continue
      }
      if (!res.ok) {
        map[p.key] = { pkg: pkgName, published: null, error: `HTTP ${res.status}`, checkedAt }
        continue
      }
      const body = await res.json()
      const latest = body && body['dist-tags'] ? String(body['dist-tags'].latest || '') : ''
      const versions = body && body.versions ? Object.keys(body.versions).length : 0
      const meta = body && body.versions && latest ? body.versions[latest] || {} : {}
      const repoRaw = meta.repository || (body && body.repository) || ''
      const repoUrl = typeof repoRaw === 'string' ? repoRaw : repoRaw && repoRaw.url ? repoRaw.url : ''
      const authorRaw = meta.author || (body && body.author) || ''
      const authorName = typeof authorRaw === 'string' ? authorRaw : (authorRaw && authorRaw.name) || ''
      const maintainers = ((body && body.maintainers) || []).map((m) => (m && m.name) || '')
      const repoOwner = repoUrl ? (parseRepo(repoUrl) || {}).owner || '' : ''
      const via = []
      if (repoOwner && hasAlias(cfg.aliases, repoOwner)) via.push('repository')
      if (authorName && hasAlias(cfg.aliases, authorName)) via.push('author')
      if (maintainers.some((m) => hasAlias(cfg.aliases, m))) via.push('maintainer')
      const time = body && body.time && body.time[latest] ? String(body.time[latest]) : ''
      map[p.key] = {
        pkg: pkgName,
        published: via.length ? true : 'taken',
        latest,
        versions,
        time,
        via,
        foreignOwner: via.length ? '' : authorName || maintainers[0] || '',
        checkedAt,
      }
    } catch (err) {
      map[p.key] = { pkg: pkgName, published: null, error: String((err && err.message) || err), checkedAt }
    }
  }
  const cache = { fetchedAt: new Date().toISOString(), aliases: cfg.aliases, map }
  writeJson(npmCacheFile(), cache)
  return cache
}

// —— 组装快照 ——

function installedOf(p, installed) {
  const names = new Set([p.name, ...p.variants.map((v) => v.name)])
  const dirs = new Set(p.variants.map((v) => norm(v.dir)))
  const myRepo = p.github && p.github.repo ? repoKey(p.github.repo.url) : ''
  for (const [depName, rawSpec] of Object.entries(installed.deps)) {
    const spec = String(rawSpec || '')
    if (spec.startsWith('link:')) {
      if (dirs.has(norm(spec.slice(5)))) {
        return { installed: true, depName, spec, enabled: installed.bundles.has(depName) }
      }
      continue
    }
    if (names.has(depName)) {
      return { installed: true, depName, spec, enabled: installed.bundles.has(depName) }
    }
    if (myRepo && /^(github:|git\+https?:)/i.test(spec) && repoKey(spec.replace(/^github:/, 'https://github.com/')) === myRepo) {
      return { installed: true, depName, spec, enabled: installed.bundles.has(depName) }
    }
  }
  return { installed: false, depName: '', spec: '', enabled: false }
}

function pickVersion(p) {
  const publicVariant = p.variants.find((v) => !v.name.startsWith('@local/') && v.version)
  return publicVariant ? publicVariant.version : p.variants[0] ? p.variants[0].version : ''
}

function pickDescription(p) {
  const withText = p.variants.find((v) => v.description)
  return withText ? withText.description : ''
}

function enrich(p, caches, cfg, installed) {
  const github = githubOf(p, cfg, caches.github)
  const market = marketLookup(caches.market, { ...p, github }, cfg)
  const npmEntry = caches.npm && caches.npm.map ? caches.npm.map[p.key] : null
  const publicNames = p.variants.map((v) => v.name).filter((n) => !n.startsWith('@local/'))
  const install = installedOf({ ...p, github }, installed)
  const dist = p.variants.flatMap((v) => v.dist.map((f) => ({ dir: v.dir, file: f })))
  const versions = Array.from(new Set(p.variants.map((v) => v.version).filter(Boolean)))
  // 回收站判定：本机没装、且没有任何对外通道（GitHub / 商城 / npm 全空）→ 按废弃处理。
  // 「没装」单独一条不足以判废：换一台机器打开面板时所有插件都没装，那不算废弃。
  const archived = !install.installed && github.status !== 'pushed' && market.status !== 'listed' && !(npmEntry && npmEntry.published === true)
  return {
    key: p.key,
    name: p.name,
    version: pickVersion(p),
    versions,
    description: pickDescription(p),
    archived,
    archiveWhy: {
      installed: install.installed,
      github: github.status === 'pushed',
      market: market.status === 'listed',
      npm: Boolean(npmEntry && npmEntry.published === true),
    },
    kinds: { client: p.variants.some((v) => v.client) },
    variants: p.variants.map((v) => ({
      dir: v.dir,
      name: v.name,
      version: v.version,
      client: v.client,
      dist: v.dist,
      git: v.git ? { remote: v.git.remote, commit: v.git.commit } : null,
    })),
    github: {
      status: github.status,
      via: github.via || 'remote',
      repo: github.repo || null,
      remote: github.remote || '',
      commit: github.commit || '',
    },
    market: {
      status: market.status,
      owner: market.owner || '',
      matchedBy: market.matchedBy || '',
      added: market.entry ? market.entry.added : '',
      url: market.entry ? market.entry.url : '',
      page: market.entry ? market.entry.page : '',
      stars: market.entry ? market.entry.stars : null,
      marketName: market.entry ? market.entry.name : '',
      install: market.entry ? market.entry.install : '',
    },
    npm: npmEntry
      ? {
          pkg: npmEntry.pkg || p.key,
          published: npmEntry.published === undefined ? null : npmEntry.published,
          latest: npmEntry.latest || '',
          versions: npmEntry.versions || 0,
          time: npmEntry.time || '',
          via: npmEntry.via || [],
          foreignOwner: npmEntry.foreignOwner || '',
          error: npmEntry.error || '',
        }
      : {
          pkg: publicNames[0] || p.key,
          published: null,
          latest: '',
          versions: 0,
          time: '',
          via: [],
          foreignOwner: '',
          error: '',
        },
    installed: install,
    dist,
    rootDirs: p.variants.map((v) => v.dir),
  }
}

function summarize(plugins) {
  let onGithub = 0
  let onMarket = 0
  let onNpm = 0
  let allThree = 0
  let installed = 0
  let localOnly = 0
  let archived = 0
  for (const p of plugins) {
    const g = p.github.status === 'pushed'
    const m = p.market.status === 'listed'
    const n = p.npm.published === true
    if (g) onGithub += 1
    if (m) onMarket += 1
    if (n) onNpm += 1
    if (g && m && n) allThree += 1
    if (!g && !m && !n) localOnly += 1
    if (p.installed.installed) installed += 1
    if (p.archived) archived += 1
  }
  const total = plugins.length
  return { total, onGithub, onMarket, onNpm, allThree, localOnly, installed, archived, active: total - archived }
}

function loadCaches() {
  return {
    market: readJson(marketCacheFile(), null),
    npm: readJson(npmCacheFile(), null),
    github: readJson(githubCacheFile(), null),
  }
}

export function buildSnapshot(rawConfig) {
  const cfg = resolveConfig(rawConfig)
  const pluginsRaw = scanPlugins(cfg)
  const caches = loadCaches()
  const installed = readInstalled()
  const plugins = pluginsRaw
    .map((p) => enrich(p, caches, cfg, installed))
    .sort((a, b) => {
      const score = (x) =>
        (x.github.status === 'pushed' ? 2 : 0) +
        (x.market.status === 'listed' ? 2 : 0) +
        (x.npm.published === true ? 1 : 0)
      return score(b) - score(a) || a.key.localeCompare(b.key)
    })
  const githubCache = caches.github || {}
  const githubMap = githubCache.map && typeof githubCache.map === 'object' ? githubCache.map : {}
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    aliases: cfg.aliases,
    githubAccounts: cfg.githubAccounts,
    profile: profileDir(),
    roots: cfg.roots,
    cacheHours: cfg.cacheHours,
    github: {
      status: cacheStatus(githubCacheFile()).status,
      fetchedAt: githubCache.fetchedAt || null,
      probed: Object.values(githubMap).filter((v) => v && v.status === 'found' && v.via === 'guess').length,
    },
    market: {
      source: MARKET_URL,
      status: cacheStatus(marketCacheFile()).status,
      fetchedAt: caches.market ? caches.market.fetchedAt : null,
      total: caches.market ? caches.market.total : null,
      mine: caches.market ? caches.market.mine.length : null,
      error: caches.market && caches.market.error ? caches.market.error : '',
    },
    npm: {
      status: cacheStatus(npmCacheFile()).status,
      fetchedAt: caches.npm ? caches.npm.fetchedAt : null,
    },
    stats: summarize(plugins),
    plugins,
  }
}

// —— 刷新调度 ——

function setup(ctx, rawConfig) {
  const cfg = resolveConfig(rawConfig)
  let refreshing = false
  let lastError = ''
  let lastRun = ''

  // —— 热重载 ——
  // Host 半边是 Node 模块，正常要重启进程才会重新加载。为了让「点刷新」就能拿到最新扫描逻辑，
  // 这里按文件 mtime 判断源码有没有变，变了就带 query 重新 import 一次，拿新版本的 buildSnapshot。
  // 新代码有语法错时保留旧版本，面板不会白屏。
  const hot = { stamp: -1, mod: null }
  const effectiveConfig = () => ({
    ...(rawConfig && typeof rawConfig === 'object' ? rawConfig : {}),
    ...readLocalConfig(),
  })
  const liveCfg = () => resolveConfig(effectiveConfig())

  async function snapshotter() {
    const file = join(PKG_DIR, 'index.js')
    let stamp = 0
    try {
      stamp = statSync(file).mtimeMs
    } catch {
      return hot.mod
    }
    if (hot.mod && hot.stamp === stamp) return hot.mod
    try {
      const mod = await import(`${pathToFileURL(file).href}?v=${stamp}`)
      if (mod && typeof mod.buildSnapshot === 'function') {
        hot.mod = mod
        hot.stamp = stamp
      }
    } catch {
      // 新代码加载失败：继续用上一次成功的版本
    }
    return hot.mod
  }

  function stale(file) {
    const cache = readJson(file, null)
    if (!cache || !cache.fetchedAt) return true
    const age = Date.now() - new Date(cache.fetchedAt).getTime()
    return !(age >= 0 && age < cfg.cacheHours * 3600 * 1000)
  }

  function refresh(force) {
    if (refreshing) return { started: false, reason: 'busy' }
    const needMarket = force || stale(marketCacheFile())
    const needGithub = force || stale(githubCacheFile())
    const needNpm = force || stale(npmCacheFile())
    if (!needMarket && !needGithub && !needNpm) return { started: false, reason: 'fresh' }
    refreshing = true
    const plugins = scanPlugins(liveCfg())
    ;(async () => {
      const errors = []
      try {
        if (needGithub) {
          try {
            await probeGithub(plugins, cfg)
          } catch (err) {
            errors.push(`github: ${String((err && err.message) || err)}`)
          }
        }
        if (needNpm) {
          try {
            await fetchNpm(plugins, cfg)
          } catch (err) {
            errors.push(`npm: ${String((err && err.message) || err)}`)
          }
        }
        if (needMarket) {
          try {
            await fetchMarket(plugins, cfg)
          } catch (err) {
            errors.push(`market: ${String((err && err.message) || err)}`)
            const prev = readJson(marketCacheFile(), null) || {}
            writeJson(marketCacheFile(), {
              fetchedAt: new Date().toISOString(),
              source: MARKET_URL,
              total: prev.total || 0,
              aliases: cfg.aliases,
              mine: Array.isArray(prev.mine) ? prev.mine : [],
              near: Array.isArray(prev.near) ? prev.near : [],
              error: errors.join('; '),
            })
          }
        }
      } finally {
        lastError = errors.join('; ')
        lastRun = new Date().toISOString()
        refreshing = false
      }
    })()
    return { started: true }
  }

  // —— 双通道发布 ——
  // npm 与 GitHub 同一时刻起跑，各自计时，先完成的记为生效通道。npm 发布要 2FA 动态码，
  // 面板只能向用户要，所以验证码是入参；账号没开 2FA 时留空即可。
  const REGISTRY = 'https://registry.npmjs.org'
  const PUBLISH_LOG = 'publish-log.json'

  function runCmd(cmd, args, cwd) {
    return new Promise((resolve) => {
      const started = Date.now()
      const child = spawn(cmd, args, { cwd, shell: process.platform === 'win32', windowsHide: true })
      let out = ''
      child.stdout.on('data', (d) => (out += d.toString()))
      child.stderr.on('data', (d) => (out += d.toString()))
      child.on('error', (err) => resolve({ ok: false, ms: Date.now() - started, out: String(err) }))
      child.on('close', (code) => resolve({ ok: code === 0, ms: Date.now() - started, out: out.trim() }))
    })
  }

  function publishLogFile() {
    return join(cacheDir(), PUBLISH_LOG)
  }

  function readPublishLog() {
    const log = readJson(publishLogFile(), null)
    return log && Array.isArray(log.runs) ? log : { runs: [] }
  }

  function writePublishLog(entry) {
    const log = readPublishLog()
    log.runs.unshift(entry)
    writeJson(publishLogFile(), { runs: log.runs.slice(0, 20) })
  }

  async function publishNpm(dir, pkg, otp) {
    if (pkg.private) return { ok: false, ms: 0, out: 'package.json 标了 private，npm 会拒绝发布' }
    const args = ['publish', `--registry=${REGISTRY}`, '--access=public']
    if (otp) args.push(`--otp=${otp}`)
    return runCmd('npm', args, dir)
  }

  async function publishGithub(dir, pkg) {
    const tag = `v${pkg.version}`
    const asset = join(dir, 'dist', `${pkg.name}-${pkg.version}.tgz`)
    const steps = [
      ['npm', ['pack', '--pack-destination', 'dist']],
      ['git', ['push', 'origin', 'HEAD']],
      ['git', ['tag', '-a', tag, '-m', tag]],
      ['git', ['push', 'origin', tag]],
      ['gh', ['release', 'create', tag, '--title', tag, '--generate-notes', asset]],
    ]
    const started = Date.now()
    let out = ''
    for (const [binary, args] of steps) {
      const res = await runCmd(binary, args, dir)
      out += `\n$ ${binary} ${args[0]}\n${res.out.split('\n').slice(-3).join('\n')}`
      if (!res.ok) {
        // 重复执行时 tag / release 已存在，不算失败
        const tolerated = binary === 'gh' || (binary === 'git' && args[0] === 'tag')
        if (tolerated) {
          out += '\n(已存在，视为已完成)'
          continue
        }
        return { ok: false, ms: Date.now() - started, out: out.trim() }
      }
    }
    return { ok: true, ms: Date.now() - started, out: out.trim() }
  }

  async function publishDual(key, otp, skipNpm, skipGithub) {
    const plugin = scanPlugins(liveCfg()).find((p) => p.key === key)
    if (!plugin) throw new Error(`没找到插件 ${key}`)
    const dir = plugin.variants && plugin.variants[0] ? plugin.variants[0].dir : ''
    if (!dir || !existsSync(join(dir, 'package.json'))) throw new Error(`${key} 没有可发布的源码目录`)
    // otp 可留空：账号没开 2FA、或本机 ~/.npmrc 里放着 bypass-2FA 的 granular token 时，
    // npm 不需要动态码。留空却失败时，npm 会自己回 403，面板把原因显示出来。
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const [npmRes, githubRes] = await Promise.all([
      skipNpm ? Promise.resolve({ skipped: true }) : publishNpm(dir, pkg, otp),
      skipGithub ? Promise.resolve({ skipped: true }) : publishGithub(dir, pkg),
    ])
    const done = []
    if (!npmRes.skipped) done.push({ channel: 'npm', ok: npmRes.ok, ms: npmRes.ms })
    if (!githubRes.skipped) done.push({ channel: 'github', ok: githubRes.ok, ms: githubRes.ms })
    done.sort((a, b) => a.ms - b.ms)
    const entry = {
      at: new Date().toISOString(),
      key,
      package: `${pkg.name}@${pkg.version}`,
      winner: done.length ? done[0].channel : null,
      npm: npmRes,
      github: githubRes,
    }
    writePublishLog(entry)
    return entry
  }

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: BASE,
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
            // 客户端已经断开，忽略
          }
        }
        if (path === `${BASE}/scan.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { ok: false, error: 'method not allowed' })
          const force = url.searchParams.get('force') === '1'
          const kick = refresh(force)
          snapshotter()
            .then((mod) => {
              const build = mod && typeof mod.buildSnapshot === 'function' ? mod.buildSnapshot : buildSnapshot
              send(200, {
                ...build(effectiveConfig()),
                refreshing: refreshing || kick.started,
                lastRun,
                error: lastError,
                hot: { stamp: hot.stamp, reloaded: Boolean(mod) },
              })
            })
            .catch((err) => send(500, { ok: false, error: String((err && err.message) || err) }))
          return
        }
        if (path === `${BASE}/publish.json`) {
          if (req.method !== 'POST') return send(405, { ok: false, error: 'method not allowed' })
          let raw = ''
          req.on('data', (chunk) => {
            raw += chunk
            if (raw.length > 100000) req.destroy()
          })
          req.on('end', async () => {
            try {
              const body = JSON.parse(raw || '{}')
              const entry = await publishDual(
                String(body.key || ''),
                String(body.otp || '').trim(),
                Boolean(body.skipNpm),
                Boolean(body.skipGithub),
              )
              // 发布完立刻重扫，面板上的三通道状态马上跟着变
              refresh(true)
              send(200, { ok: true, entry })
            } catch (err) {
              send(400, { ok: false, error: String((err && err.message) || err) })
            }
          })
          return
        }
        if (path === `${BASE}/publish-log.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { ok: false, error: 'method not allowed' })
          return send(200, { ok: true, ...readPublishLog() })
        }
        if (path === `${BASE}/refresh.json`) {
          const kick = refresh(true)
          return send(200, { ok: true, started: kick.started, refreshing: refreshing })
        }
        return send(404, { ok: false, error: 'not found' })
      },
    }),
  )

  // 首屏先预热，别等用户点刷新
  refresh(false)
}

export function apply(ctx, config) {
  setup(ctx, config)
}

// 本地调试与二次开发用：不挂路由、不起定时器，纯计算一次快照
export function __snapshot(config) {
  return buildSnapshot(config || {})
}
export const __internals = { scanPlugins, resolveConfig, fetchMarket, fetchNpm, probeGithub, buildSnapshot }
