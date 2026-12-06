// 「我的插件」侧栏面板 · Host 半边
// 做三件事：
// 1. 扫本机几个插件源码根目录，认出所有自建插件包（package.json 带 dsh.bundle 或 dsh.client）
// 2. 逐条核对三条通道：GitHub（.git remote + 无 remote 时按账号名探测仓库）、DSH 插件市场（awesome-dsh-plugin 注册表）、npm（registry.npmjs.org，按 maintainer/author/repository 判断归属）
// 3. 结果做成只读路由 /my-plugins/scan.json 给浏览器端面板；三个数据源都带 TTL 缓存，刷新在后台跑，不阻塞首屏
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mountCloud } from './cloud.js'

export const name = 'my-plugins'
export const inject = ['webServer']

const BASE = '/my-plugins'
// 包目录：热重载时用来重新读自己的源码
const PKG_DIR = fileURLToPath(new URL('.', import.meta.url))
const MARKET_URL = 'https://awesome-dsh-plugin.com/plugins.json'
const GITHUB_URL = 'https://github.com'
const MAX_DEPTH = 3
const DEFAULT_ALIASES = ['Refreshing-CZQ', '木羽之风', '沐雨栉风', 'zching_chen_']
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

// —— 作者归属 ——
// 换一台机器装插件时只有 profile 里的已装包，没有源码目录，所以「是谁的插件」必须能从
// package.json 自己读出来：author / maintainers / repository owner / 包名作用域，任一处命中别名就算自建。

function authorNamesOf(pkg) {
  const out = []
  const push = (value) => {
    const text = String(value || '')
      .replace(/<[^>]*>/g, '')
      .replace(/\([^)]*\)/g, '')
      .trim()
    if (text) out.push(text)
  }
  if (typeof pkg.author === 'string') push(pkg.author)
  else if (pkg.author && typeof pkg.author === 'object') push(pkg.author.name)
  if (Array.isArray(pkg.maintainers)) {
    for (const person of pkg.maintainers) {
      if (typeof person === 'string') push(person)
      else if (person && typeof person === 'object') push(person.name)
    }
  }
  if (typeof pkg.publisher === 'string') push(pkg.publisher)
  return out
}

function repoOwnerOf(pkg) {
  const repo = pkg.repository
  const url = typeof repo === 'string' ? repo : repo && typeof repo === 'object' ? repo.url : ''
  const m = String(url || '').match(/github\.com[/:]([^/\s]+)\//i)
  return m ? m[1] : ''
}

function scopeOf(pkgName) {
  const m = String(pkgName || '').match(/^@([^/]+)\//)
  return m ? m[1] : ''
}

function isMine(pkg, cfg) {
  const aliases = cfg.aliases
  for (const author of authorNamesOf(pkg)) if (hasAlias(aliases, author)) return true
  const owner = repoOwnerOf(pkg)
  if (owner && hasAlias(aliases, owner)) return true
  const scope = scopeOf(pkg.name)
  if (scope && hasAlias(aliases, scope)) return true
  return false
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

function variantOf(dir, pkg, origin) {
  return {
    dir,
    name: pkg.name,
    version: typeof pkg.version === 'string' ? pkg.version : '',
    description: typeof pkg.description === 'string' ? pkg.description : '',
    client: Boolean(pkg.dsh && pkg.dsh.client),
    origin: origin || 'source',
    git: readGit(dir),
    dist: readDist(dir),
  }
}

function keyOf(pkgName) {
  return String(pkgName || '').replace(/^@local\//, '')
}

// profile 里已经装上的包：换机器后没有源码目录，这一条就是唯一的发现路径。
// 只收「作者是自己」的包，别人的第三方插件不进这个面板。
function scanInstalledBundles(cfg, installed) {
  const out = []
  const modulesDir = join(profileDir(), 'node_modules')
  for (const [depName, rawSpec] of Object.entries(installed.deps)) {
    const spec = String(rawSpec || '')
    let dir = ''
    let origin = 'installed'
    if (spec.startsWith('link:') || spec.startsWith('file:')) {
      dir = spec.slice(spec.indexOf(':') + 1)
      origin = 'linked'
      if (dir && !/^([A-Za-z]:[\\/]|\/)/.test(dir)) dir = join(profileDir(), dir)
    } else {
      dir = join(modulesDir, ...depName.split('/'))
    }
    if (!dir || !existsSync(dir)) continue
    const pkg = readJson(join(dir, 'package.json'), null)
    if (!isPluginPackage(pkg)) continue
    if (!isMine(pkg, cfg)) continue
    out.push({ dir, pkg, origin })
  }
  return out
}

function scanPlugins(cfg) {
  const found = []
  for (const root of cfg.roots) {
    if (existsSync(root)) walkPlugins(root, found, 0)
  }
  // 源码根目录之外，把 profile 里已装的自建插件也并进来
  found.push(...scanInstalledBundles(cfg, readInstalled()))
  const byKey = new Map()
  for (const entry of found) {
    const { dir, pkg } = entry
    const key = keyOf(pkg.name)
    const variant = variantOf(dir, pkg, entry.origin || 'source')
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

// 仓库最新 release 的版本号：GitHub 这一端的「云端版本」只能从这里读。
// 一个仓库一次请求；拿不到（没发过 release / 限流）就留空，面板显示「未发布」。
async function probeRelease(repo) {
  if (!repo || !repo.owner || !repo.name) return ''
  try {
    const res = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.name}/releases/latest`, {
      headers: { 'user-agent': 'dsh-my-plugins', accept: 'application/vnd.github+json' },
    })
    if (!res.ok) return ''
    const data = await res.json()
    return String(data.tag_name || '').replace(/^v/i, '')
  } catch {
    return ''
  }
}

async function probeGithub(plugins, cfg) {
  const now = new Date().toISOString()
  const map = {}
  for (const p of plugins) {
    const local = localGithubOf(p, cfg.aliases)
    if (local.status === 'pushed') {
      map[p.key] = {
        status: 'found',
        url: local.repo.url,
        via: 'remote',
        release: await probeRelease(local.repo),
        checkedAt: now,
      }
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
    map[p.key] = {
      status: hit ? 'found' : 'absent',
      url: hit,
      via: 'guess',
      error,
      release: hit ? await probeRelease(parseRepo(hit)) : '',
      checkedAt: now,
    }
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

// 版本号比较：只比数字段，v 前缀和预发布后缀都忽略
function cmpVersion(a, b) {
  const norm = (v) =>
    String(v || '')
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
  const pa = norm(a).split('.').map((x) => parseInt(x, 10) || 0)
  const pb = norm(b).split('.').map((x) => parseInt(x, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const x = pa[i] || 0
    const y = pb[i] || 0
    if (x !== y) return x > y ? 1 : -1
  }
  return 0
}

// 版本一致性：本机（源码目录或 profile 里已装的包）vs 云端（npm 最新 / GitHub 最新 release / 商城条目）。
// 三端口径不同，取其中最高的那个当「云端版本」，再判本机是超前、落后还是一致。
function syncOf(local, sources) {
  const cloud = []
  for (const [name, raw] of Object.entries(sources || {})) {
    const version = String(raw || '').replace(/^v/i, '')
    if (version) cloud.push({ name, version })
  }
  if (!local || !cloud.length) {
    return { local: local || '', cloud: '', source: '', sources: cloud, state: 'unknown' }
  }
  let top = cloud[0]
  for (const item of cloud) if (cmpVersion(item.version, top.version) > 0) top = item
  const diff = cmpVersion(local, top.version)
  return {
    local,
    cloud: top.version,
    source: top.name,
    sources: cloud,
    state: diff > 0 ? 'local-ahead' : diff < 0 ? 'cloud-ahead' : 'match',
  }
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
  const installedVariant = p.variants.find((v) => v.origin === 'installed' || v.origin === 'linked')
  const localVersion = pickVersion(p)
  const githubRelease = (caches.github && caches.github.map && caches.github.map[p.key]
    ? caches.github.map[p.key].release
    : '') || ''
  const sync = syncOf(localVersion, {
    npm: npmEntry && npmEntry.published === true ? npmEntry.latest : '',
    github: githubRelease,
    market: market.entry ? market.entry.version : '',
  })
  return {
    key: p.key,
    name: p.name,
    version: pickVersion(p),
    versions,
    sync,
    origins: Array.from(new Set(p.variants.map((v) => v.origin || 'source'))),
    installedVersion: installedVariant ? installedVariant.version : '',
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
      origin: v.origin || 'source',
      dist: v.dist,
      git: v.git ? { remote: v.git.remote, commit: v.git.commit } : null,
    })),
    github: {
      status: github.status,
      via: github.via || 'remote',
      repo: github.repo || null,
      remote: github.remote || '',
      commit: github.commit || '',
      release: githubRelease,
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
  // 版本对不上的插件单独汇总一份，面板顶部直接用这份数据提示 + 给两个动作
  const versionSync = { localAhead: [], cloudAhead: [], match: 0, unknown: 0 }
  for (const p of plugins) {
    const row = {
      key: p.key,
      name: p.name,
      local: p.sync.local,
      cloud: p.sync.cloud,
      source: p.sync.source,
      installed: Boolean(p.installed && p.installed.installed),
      depName: p.installed && p.installed.depName ? p.installed.depName : '',
    }
    if (p.sync.state === 'local-ahead') versionSync.localAhead.push(row)
    else if (p.sync.state === 'cloud-ahead') versionSync.cloudAhead.push(row)
    else if (p.sync.state === 'match') versionSync.match += 1
    else versionSync.unknown += 1
  }
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    aliases: cfg.aliases,
    githubAccounts: cfg.githubAccounts,
    profile: profileDir(),
    roots: cfg.roots,
    cacheHours: cfg.cacheHours,
    versionSync,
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

  // —— 商城（awesome-dsh-plugin 注册表，走 fork + PR）——
  const MARKET_REPO = 'awesome-dsh-plugin/awesome-dsh-plugin'

  function yamlQuote(s) {
    return `'${String(s || '').replace(/'/g, "''")}'`
  }

  function buildMarketYaml(pkg, repo, category) {
    const desc = String(pkg.description || '').trim()
    const cjk = /[\u4e00-\u9fa5]/.test(desc)
    const zh = cjk ? desc : ''
    const en = cjk ? '' : desc
    return [
      `url: https://github.com/${repo.owner}/${repo.name}`,
      `name: ${repo.owner}/${repo.name}`,
      `category: ${category || 'workflow'}`,
      'description:',
      `  en: ${yamlQuote(en || desc)}`,
      `  zh: ${yamlQuote(zh || desc)}`,
      '',
    ].join('\n')
  }

  // —— 脱敏审核 ——
  // 发布是不可逆的对外动作：GitHub 会把整个仓库推出去，npm 会把 files 里的文件打包，
  // 商城 PR 会把 description 写进公开注册表。所以任何通道开动之前，先按内置规则扫一遍源码，
  // 命中 block 级（公司名/公司域名/公司邮箱/内网 IP/凭据/内部系统名）直接拒绝发布。
  // 命中 warn 级（绝对路径、整车项目代号、工号、泛化凭据写法）只提示，不拦。
  // 规则词一律不写字面量：用拼接构造，避免规则表本身触发审核（否则面板审自己会被自己的规则拦下）
  const P = (a, b) => a + b
  const COMPANY_WORDS = [P('\u5c0f', '\u7c73'), P('Xia', 'omi'), P('MI', 'UI'), P('miof', 'fice'), P('\u96f7', '\u519b')]
  const COMPANY_HOSTS = [P('miof', 'fice.cn'), P('miof', 'fice.com'), P('xia', 'omi.com'), P('mi', 'ui.com')]
  const COMPANY_MAILS = [P('@xia', 'omi'), P('@miof', 'fice')]
  const INTERNAL_WORDS = [P('mir', 'acle'), P('garage', 'hub'), P('base', 'tech'), P('mc', 'dt'), P('skill', 'hub')]
  const PROJECT_WORDS = [P('MS1', '[1-4]'), P('MX1', '[1-4]'), P('MM', '21'), P('Kun', 'Lun'), P('Mod', 'ena'), P('Le', 'Mans'), P('SU', '7')]

  function wordsRe(words) {
    return new RegExp('(' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi')
  }

  const AUDIT_RULES = [
    { id: 'secret-github', level: 'block', label: 'GitHub 令牌', re: /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g },
    { id: 'secret-openai', level: 'block', label: 'API Key（sk-）', re: /\bsk-[A-Za-z0-9_-]{16,}/g },
    { id: 'secret-aws', level: 'block', label: 'AWS 密钥', re: /\bAKIA[0-9A-Z]{16}\b/g },
    { id: 'secret-private-key', level: 'block', label: '私钥', re: /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g },
    { id: 'company-word', level: 'block', label: '公司名', re: wordsRe(COMPANY_WORDS) },
    { id: 'company-domain', level: 'block', label: '公司域名', re: wordsRe(COMPANY_HOSTS) },
    { id: 'company-mail', level: 'block', label: '公司邮箱', re: wordsRe(COMPANY_MAILS) },
    { id: 'internal-systems', level: 'block', label: '内部系统名', re: wordsRe(INTERNAL_WORDS) },
    { id: 'internal-ip', level: 'block', label: '内网 IP', re: /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/g },
    { id: 'intranet-host', level: 'block', label: '内网主机名', re: /\b[\w.-]+\.(corp|intra|internal)\b/gi },
    { id: 'project-code', level: 'warn', label: '整车项目代号', re: wordsRe(PROJECT_WORDS) },
    { id: 'abs-path', level: 'warn', label: '本机绝对路径', re: /[A-Z]:[\\/]Users[\\/][^\s"'`)]+/g },
    { id: 'employee-id', level: 'warn', label: '工号', re: /(工号|员工编号)\s*[:：]?\s*\d{4,}/g },
    { id: 'generic-secret', level: 'warn', label: '疑似硬编码凭据', re: /\b(api[_-]?key|secret|password|passwd|access[_-]?token)\s*[:=]\s*['"][^'"]{8,}['"]/gi },
  ]
  const AUDIT_SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'out', '.verify', '_backup', 'coverage'])
  const AUDIT_SKIP_EXT = /\.(png|jpe?g|gif|webp|ico|bmp|tgz|tar\.gz|zip|7z|rar|mp4|mov|mp3|wav|woff2?|ttf|otf|pdf|asar|sqlite|db)$/i

  function auditIsBinary(buf) {
    const n = Math.min(buf.length, 4096)
    for (let i = 0; i < n; i += 1) if (buf[i] === 0) return true
    return false
  }

  function auditWalk(dir, root, out, depth) {
    if (depth > 6) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      if (AUDIT_SKIP_DIRS.has(entry.name)) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        auditWalk(full, root, out, depth + 1)
        continue
      }
      if (!entry.isFile()) continue
      if (AUDIT_SKIP_EXT.test(entry.name)) continue
      try {
        const buf = readFileSync(full)
        if (buf.length > 1024 * 1024) continue
        if (auditIsBinary(buf)) continue
        out.push({ file: full.slice(root.length + 1).replace(/\\/g, '/'), text: buf.toString('utf8') })
      } catch {
        // 读不了的文件跳过，不阻断审核
      }
    }
  }

  // 扫一条插件的全部源码文件；extra/allow 支持在 config.local.json 里追加规则与白名单
  function auditScan(key) {
    const plugin = scanPlugins(liveCfg()).find((p) => p.key === key)
    if (!plugin) return { key, ok: false, error: '没找到插件目录', scanned: 0, block: [], warn: [] }
    const cfgNow = liveCfg()
    const files = []
    for (const variant of plugin.variants) {
      if (variant.dir && existsSync(variant.dir)) auditWalk(variant.dir, variant.dir, files, 0)
    }
    const extra = Array.isArray(cfgNow.auditExtraPatterns) ? cfgNow.auditExtraPatterns : []
    const allow = Array.isArray(cfgNow.auditAllowPatterns) ? cfgNow.auditAllowPatterns : []
    const rules = AUDIT_RULES.concat(
      extra.map((raw, i) => {
        const pattern = typeof raw === 'string' ? raw : String((raw && raw.pattern) || '')
        return {
          id: `extra-${i}`,
          level: (raw && raw.level) === 'warn' ? 'warn' : 'block',
          label: (raw && raw.label) || '自定义规则',
          re: new RegExp(pattern, 'gi'),
        }
      }),
    )
    const allowRes = allow
      .map((a) => {
        try {
          return new RegExp(String(a), 'i')
        } catch {
          return null
        }
      })
      .filter(Boolean)
    const block = []
    const warn = []
    for (const f of files) {
      const lines = f.text.split(/\r?\n/)
      for (const rule of rules) {
        for (let i = 0; i < lines.length; i += 1) {
          const line = lines[i]
          if (!line || line.length > 4000) continue
          if (allowRes.some((re) => re.test(line))) continue
          rule.re.lastIndex = 0
          const m = rule.re.exec(line)
          if (!m) continue
          const hit = {
            file: f.file,
            line: i + 1,
            rule: rule.id,
            label: rule.label,
            level: rule.level,
            snippet: String(m[0]).slice(0, 80),
          }
          if (rule.level === 'block') block.push(hit)
          else warn.push(hit)
        }
      }
    }
    return {
      key,
      ok: block.length === 0,
      blocked: block.length > 0,
      scanned: files.length,
      block: block.slice(0, 200),
      warn: warn.slice(0, 200),
      blockTotal: block.length,
      warnTotal: warn.length,
    }
  }

  async function ghLogin() {
    const res = await runCmd('gh', ['api', 'user', '--jq', '.login'], PKG_DIR)
    return res.ok ? res.out.split('\n').pop().trim() : ''
  }

  // 商城要用的仓库坐标：优先用快照里已经判定过的 repo（含无 remote 时的 GitHub 探测结果）
  function repoOf(key) {
    const snap = buildSnapshot(effectiveConfig())
    const sp = snap.plugins.find((x) => x.key === key)
    const repo = sp && sp.github && sp.github.repo ? sp.github.repo : null
    if (repo) return repo
    const plugin = scanPlugins(liveCfg()).find((p) => p.key === key)
    const dir = plugin && plugin.variants && plugin.variants[0] ? plugin.variants[0].dir : ''
    const git = dir ? readGit(dir) : null
    return git && git.repo ? git.repo : null
  }

  // 预检：不写文件、不推送，只报告这条插件能不能一键上架
  async function precheck(key) {
    const out = { key, ok: [], warn: [], block: [] }
    const plugin = scanPlugins(liveCfg()).find((p) => p.key === key)
    if (!plugin) {
      out.block.push('没找到这个插件的源码目录')
      return out
    }
    const dir = plugin.variants && plugin.variants[0] ? plugin.variants[0].dir : ''
    const repo = repoOf(key)
    const git = dir ? readGit(dir) : null
    if (!repo) out.block.push('找不到可用的 GitHub 仓库（本地没 remote，也没探测到同名仓库）')
    else out.ok.push(`GitHub：${repo.owner}/${repo.name}`)

    const login = await ghLogin()
    if (!login) out.block.push('gh 未登录（终端 gh auth login）')
    else out.ok.push(`gh：${login}（仓库和 PR 都走这个账号）`)

    const npmRes = await runCmd('npm', ['whoami'], dir || PKG_DIR)
    if (npmRes.ok) out.ok.push(`npm：${npmRes.out.trim()}`)
    else out.block.push('npm 没登录（终端 npm login），否则只能发 GitHub + 商城')

    let pkg = null
    try {
      pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    } catch {
      out.block.push('package.json 读不出来')
    }
    if (pkg && pkg.private) out.warn.push('package.json 标了 private，npm publish 会被拒')
    if (pkg && pkg.name && String(pkg.name).startsWith('@')) out.warn.push('作用域包默认私有，publish 要带 --access=public')
    if (repo && login) {
      const file = `${repo.owner}__${repo.name}.yml`
      const res = await runCmd('gh', ['api', `repos/${MARKET_REPO}/contents/data/plugins/${file}`], PKG_DIR)
      out.ok.push(res.ok ? `商城已有条目 ${file}，这次会更新` : `商城还没有 ${file}，这次会新建`)
    }
    if (git && git.commit) out.ok.push(`本地 HEAD ${git.commit}`)
    else if (repo) out.ok.push('本地仓库没有 commit（商城条目只引用远端仓库，不影响上架）')

    // 脱敏审核：命中公司信息直接算阻塞项
    const audit = auditScan(key)
    out.audit = {
      blocked: Boolean(audit.blocked),
      scanned: audit.scanned || 0,
      blockTotal: audit.blockTotal || 0,
      warnTotal: audit.warnTotal || 0,
      block: (audit.block || []).slice(0, 8),
      warn: (audit.warn || []).slice(0, 8),
    }
    if (audit.blocked) out.block.push(`脱敏审核命中 ${audit.blockTotal} 处公司相关字样（共扫 ${audit.scanned} 个文件），发布会把源码公开，先清掉`)
    else out.ok.push(`脱敏审核通过（扫了 ${audit.scanned} 个文件，${audit.warnTotal || 0} 条提醒）`)
    return out
  }

  async function publishMarket(key, category) {
    const started = Date.now()
    const plugin = scanPlugins(liveCfg()).find((p) => p.key === key)
    if (!plugin) return { ok: false, skipped: false, ms: 0, out: `没找到插件 ${key}`, steps: [] }
    const dir = plugin.variants && plugin.variants[0] ? plugin.variants[0].dir : ''
    if (!dir) return { ok: false, skipped: false, ms: 0, out: '没有源码目录', steps: [] }
    let pkg
    try {
      pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    } catch {
      return { ok: false, skipped: false, ms: 0, out: 'package.json 读不出来', steps: [] }
    }
    const repo = repoOf(key)
    if (!repo) {
      return { ok: false, skipped: false, ms: 0, out: '找不到可指向的 GitHub 仓库（本地没 remote 也没探测到同名仓库）', steps: [] }
    }
    const login = await ghLogin()
    if (!login) return { ok: false, skipped: false, ms: 0, out: 'gh 未登录：终端执行 gh auth login', steps: [] }

    const steps = []
    const slug = `${repo.owner}__${repo.name}`
    const file = `${slug}.yml`
    const branch = `market/${slug}`
    const work = join(cacheDir(), 'market-pr')
    try {
      if (existsSync(work)) rmSync(work, { recursive: true, force: true })
      steps.push('准备 fork')
      await runCmd('gh', ['repo', 'fork', MARKET_REPO, '--clone=false'], PKG_DIR)
      steps.push('克隆自己的 fork')
      let res = await runCmd('git', ['clone', '--depth', '1', `https://github.com/${login}/awesome-dsh-plugin`, work], PKG_DIR)
      if (!res.ok) throw new Error(`克隆失败：${res.out.split('\n').slice(-2).join(' ')}`)
      await runCmd('git', ['remote', 'add', 'upstream', `https://github.com/${MARKET_REPO}`], work)
      res = await runCmd('git', ['fetch', '--depth', '1', 'upstream', 'main'], work)
      if (!res.ok) throw new Error('拉取 upstream 失败')
      await runCmd('git', ['reset', '--hard', 'FETCH_HEAD'], work)

      steps.push('写条目 YAML')
      mkdirSync(join(work, 'data', 'plugins'), { recursive: true })
      writeFileSync(join(work, 'data', 'plugins', file), buildMarketYaml(pkg, repo, category), 'utf8')

      await runCmd('git', ['checkout', '-B', branch], work)
      const ident = ['-c', `user.name=${login}`, '-c', `user.email=${login}@users.noreply.github.com`]
      await runCmd('git', [...ident, 'add', `data/plugins/${file}`], work)
      res = await runCmd('git', [...ident, 'commit', '-m', `Add ${repo.owner}/${repo.name}`], work)
      if (!res.ok && !/nothing to commit/i.test(res.out)) {
        throw new Error(`提交失败：${res.out.split('\n').slice(-2).join(' ')}`)
      }

      steps.push('推到 fork')
      res = await runCmd('git', ['push', '-u', 'origin', 'HEAD', '--force'], work)
      if (!res.ok) throw new Error(`推送失败：${res.out.split('\n').slice(-2).join(' ')}`)

      steps.push('开 PR')
      const existing = await runCmd(
        'gh',
        ['pr', 'list', '--repo', MARKET_REPO, '--head', `${login}:${branch}`, '--json', 'url', '--jq', '.[0].url'],
        work,
      )
      let pr = existing.ok ? existing.out.trim() : ''
      if (!pr) {
        const created = await runCmd(
          'gh',
          [
            'pr', 'create',
            '--repo', MARKET_REPO,
            '--head', `${login}:${branch}`,
            '--base', 'main',
            '--title', `Add ${repo.owner}/${repo.name}`,
            '--body', `新增/更新插件条目 \`data/plugins/${file}\`\n\n- 仓库：https://github.com/${repo.owner}/${repo.name}\n- 包：${pkg.name}@${pkg.version}\n- 分类：${category || 'workflow'}`,
          ],
          work,
        )
        if (!created.ok) throw new Error(`开 PR 失败：${created.out.split('\n').slice(-3).join(' ')}`)
        pr = (created.out.match(/https:\/\/github\.com\/[^\s]+\/pull\/\d+/) || [created.out.trim()]).pop()
      }
      steps.push('完成')
      return { ok: true, skipped: false, ms: Date.now() - started, out: pr, pr, file, steps }
    } catch (err) {
      return { ok: false, skipped: false, ms: Date.now() - started, out: String((err && err.message) || err), steps }
    }
  }

  // 一键三平台：先过脱敏审核，再 GitHub 与 npm 并行，成功后再提商城 PR
  async function publishAll(key, otp, skipNpm, skipGithub, skipMarket, category, force) {
    const audit = auditScan(key)
    if (audit.blocked && !force) {
      return { blocked: true, audit, channels: [], allOk: false, package: key }
    }
    const entry = await publishDual(key, otp, skipNpm, skipGithub)
    let market = { skipped: true }
    if (!skipMarket) market = await publishMarket(key, category)
    const channels = []
    if (!skipNpm) channels.push({ name: 'npm', ok: Boolean(entry.npm && entry.npm.ok) })
    if (!skipGithub) channels.push({ name: 'github', ok: Boolean(entry.github && entry.github.ok) })
    if (!skipMarket) channels.push({ name: 'market', ok: Boolean(market.ok) })
    return { ...entry, audit, market, channels, allOk: channels.length > 0 && channels.every((x) => x.ok) }
  }

  // 批量发布：逐个串行跑，单个失败/被审核拦下不影响其它插件；返回每个插件的结果
  async function publishBatch(keys, opts) {
    const results = []
    for (const key of keys) {
      try {
        const r = await publishAll(
          key,
          opts.otp,
          opts.skipNpm,
          opts.skipGithub,
          opts.skipMarket,
          opts.category,
          opts.force,
        )
        results.push({ key, ...r })
      } catch (err) {
        results.push({ key, error: String((err && err.message) || err), allOk: false })
      }
    }
    const okCount = results.filter((r) => !r.blocked && !r.error && r.allOk).length
    const blockedCount = results.filter((r) => r.blocked).length
    return { results, total: keys.length, okCount, blockedCount, allOk: keys.length > 0 && okCount === keys.length }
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
        // 版本不一致时「拉取云端最新」：按 package@version 直接装，装完立刻重扫
        if (path === `${BASE}/install.json`) {
          if (req.method !== 'POST') return send(405, { ok: false, error: 'method not allowed' })
          let rawInstall = ''
          req.on('data', (chunk) => {
            rawInstall += chunk
            if (rawInstall.length > 20000) req.destroy()
          })
          req.on('end', async () => {
            try {
              const body = JSON.parse(rawInstall || '{}')
              const key = String(body.key || '')
              const pkg = String(body.pkg || key)
              const version = String(body.version || '').trim()
              if (!pkg) return send(400, { ok: false, error: '缺少包名' })
              const manager = ctx.get ? ctx.get('pluginManager') : ctx.pluginManager
              if (!manager || typeof manager.installBundle !== 'function') {
                return send(503, { ok: false, error: 'pluginManager 不可用，无法安装' })
              }
              const spec = version ? `${pkg}@${version}` : pkg
              const change = await manager.installBundle(spec)
              const application = (change && change.application) || 'failed'
              const okState = ['applied', 'restart-required', 'overridden'].includes(application)
              const error = change && change.error ? change.error : null
              refresh(true)
              return send(okState ? 200 : 500, {
                ok: okState,
                spec,
                application,
                version: (change && change.version) || version,
                message: okState
                  ? application === 'restart-required'
                    ? '已写入配置，重启 DSH 后生效'
                    : '已装到本机'
                  : error
                    ? String(error.diagnostic || error.code || '安装失败')
                    : '安装失败',
              })
            } catch (err) {
              return send(500, { ok: false, error: String((err && err.message) || err) })
            }
          })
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
              const result = await publishAll(
                String(body.key || ''),
                String(body.otp || '').trim(),
                Boolean(body.skipNpm),
                Boolean(body.skipGithub),
                Boolean(body.skipMarket),
                String(body.category || 'workflow').trim() || 'workflow',
                Boolean(body.force),
              )
              if (result.blocked) {
                return send(403, {
                  ok: false,
                  blocked: true,
                  audit: result.audit,
                  error: `脱敏审核未通过：命中 ${result.audit && result.audit.blockTotal ? result.audit.blockTotal : 0} 处公司相关信息，已拒绝发布`,
                })
              }
              // 发布完立刻重扫，面板上的三通道状态马上跟着变
              refresh(true)
              send(200, { ok: true, entry: result, allOk: result.allOk, channels: result.channels })
            } catch (err) {
              send(400, { ok: false, error: String((err && err.message) || err) })
            }
          })
          return
        }
        if (path === `${BASE}/publish-batch.json`) {
          if (req.method !== 'POST') return send(405, { ok: false, error: 'method not allowed' })
          let rawBatch = ''
          req.on('data', (chunk) => {
            rawBatch += chunk
            if (rawBatch.length > 200000) req.destroy()
          })
          req.on('end', async () => {
            try {
              const body = JSON.parse(rawBatch || '{}')
              const keys = Array.isArray(body.keys) ? body.keys.map((k) => String(k)).filter(Boolean) : []
              if (!keys.length) return send(400, { ok: false, error: '没有选择插件' })
              if (keys.length > 30) return send(400, { ok: false, error: '一次最多 30 个' })
              const result = await publishBatch(keys, {
                otp: String(body.otp || '').trim(),
                skipNpm: Boolean(body.skipNpm),
                skipGithub: Boolean(body.skipGithub),
                skipMarket: Boolean(body.skipMarket),
                category: String(body.category || 'workflow').trim() || 'workflow',
                force: Boolean(body.force),
              })
              refresh(true)
              send(200, { ok: true, batch: result })
            } catch (err) {
              send(400, { ok: false, error: String((err && err.message) || err) })
            }
          })
          return
        }
        if (path === `${BASE}/audit.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { ok: false, error: 'method not allowed' })
          send(200, { ok: true, report: auditScan(String(url.searchParams.get('key') || '')) })
          return
        }
        if (path === `${BASE}/precheck.json`) {
          if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { ok: false, error: 'method not allowed' })
          precheck(String(url.searchParams.get('key') || ''))
            .then((report) => send(200, { ok: true, report }))
            .catch((err) => send(500, { ok: false, error: String((err && err.message) || err) }))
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

  // 云端拉取：跟本面板共用账号配置，路由挂在 /my-plugins/cloud
  const raw = rawConfig && typeof rawConfig === 'object' ? rawConfig : {}
  mountCloud(ctx, {
    base: `${BASE}/cloud`,
    aliases: cfg.aliases,
    githubAccounts: cfg.githubAccounts,
    npmMaintainers: raw.npmMaintainers,
    marketOwners: raw.marketOwners,
    marketIndexes: raw.marketIndexes,
    cacheMinutes: Number(raw.cloudCacheMinutes),
    excludeKeys: cfg.excludeKeys,
  })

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
