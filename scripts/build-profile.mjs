// build-profile：对当前宿主实测生成画像（只读宿主）
//
// 输入：最近一版参考表 profiles/_carried/<版本>.json（默认自动取最高版本，
//       也可 --from=<版本> 指定；表本身来自上一代画像，不要手改表来"造"画像）
// 输出：profiles/hosts/<version>/profile.json
//
// 版本演进纪律：新版本永远从「上一版画像」出发，不从更老的表出发——
// 老表里有的锚早被上一版手改过，从老表起会把手改成果整个丢掉。
//
// 做的事：算 sha/size、逐锚计数、把活着的锚留下、把死掉的写进 verify.knownGone、
// 记录块补丁在 2.36 上到底放不放得下、核对 asar defaults 模块是否还能定位。
// 不做的事：不重锚（那是 S4 的 reanchor）、不写宿主。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { loadConfig, profilePath, ROOT } from '../src/util/paths.mjs'
import { ensureDir, readJson, sha256, sha256File, writeJson } from '../src/util/fs.mjs'
import { countOccurrences, equalLength } from '../src/util/bytes.mjs'
import { blockFit } from '../src/host/anchors.mjs'
import { openAsar, findByContent, readEntry } from '../src/host/asar/read.mjs'
import { log } from '../src/util/log.mjs'
import { asarVersion, hostVersion } from '../src/util/paths.mjs'
import { constantsOf } from '../src/host/asar/rewrite.mjs'
import { getOriginal, originalKeyFor } from '../src/state/backups.mjs'

const cfg = loadConfig()
const carriedFile = pickCarried()

// --from=<版本> 指定参考表；否则取 _carried 下最高版本
function pickCarried() {
  const dir = join(ROOT, 'profiles', '_carried')
  const arg = (process.argv.slice(2).find((a) => a.startsWith('--from=')) || '').split('=')[1]
  if (arg) return join(dir, arg + '.json')
  let best = null
  try {
    for (const n of readdirSync(dir)) {
      if (!n.endsWith('.json')) continue
      const v = n.slice(0, -5)
      if (!best || cmpVer(v, best) > 0) best = v
    }
  } catch { /* 目录不存在就报下面那个错 */ }
  return best ? join(dir, best + '.json') : join(dir, 'none.json')
}

function cmpVer(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0)
    if (d) return d
  }
  return 0
}

if (!cfg.hostRoot) { log.error('host not found'); process.exit(2) }
if (!existsSync(carriedFile)) { log.error('carried table missing: ' + carriedFile); process.exit(2) }

const binary = readFileSync(cfg.binaryPath)

// 已装甲的机器上再建画像时，探针在 live 里已经没了 —— 一律对着原件建
const liveMarker = (readJson(profilePath(cfg, hostVersion(cfg.hostRoot) || 'x'), {}) || {}).binary?.marker || '**[ARMOR v3]'
const origKey = originalKeyFor(cfg, cfg.binaryPath)
const orig = origKey ? getOriginal(cfg, origKey) : null
const armored = binary.includes(Buffer.from(liveMarker, 'utf8'))
const buf = armored && orig ? orig.buf : binary
if (armored) log.info(orig ? 'binary 已装甲 → 对着原件建画像' : 'binary 已装甲但找不到原件 → 强行对 live 建（会全是死锚）')

const carried = readJson(carriedFile, null)
const carriedVersion = carriedFile.replace(/\\/g, '/').split('/').pop().replace(/\.json$/, '')
const version = hostVersion(cfg.hostRoot)
if (!version) { log.error('cannot read host version'); process.exit(2) }

const alive = []
const gone = []
const classify = (kind, list) => {
  const keep = []
  for (const p of list || []) {
    const n = countOccurrences(buf, p.probe)
    if (n > 0) { keep.push(p); alive.push({ kind, probe: p.probe.slice(0, 60) }) }
    else { gone.push({ kind, probe: p.probe, repl: p.repl }) }
  }
  return keep
}

const sentencePatches = classify('sentence', carried.sentencePatches)
const fixedPatches = classify('fixed', carried.fixedPatches)
const linePatches = classify('line', carried.linePatches)

// 跨行锚（句级会拍平换行）：标出来，交给 reanchor 处理
const crossLine = sentencePatches.filter((p) => p.probe.includes('\n')).map((p) => p.probe.slice(0, 60))

const bf = carried.blockReplacement
  ? blockFit(buf, carried.blockReplacement)
  : { ok: false, why: 'none' }

// asar：定位 defaults 模块 + 记录常量原值
const asar = openAsar(cfg.asarPath)
const spec = carried.asar?.defaultsModule || { mustContain: ['LS_CLOUD_CODE_ENDPOINT', '--cloud_code_endpoint'], maxCandidates: 2 }
const hits = findByContent(asar, spec.mustContain, { maxCandidates: spec.maxCandidates + 1 })
const modText = hits.length === 1 ? readEntry(asar, hits[0]).toString('utf8') : null
const consts = modText ? constantsOf(modText) : []

const equipped = [...sentencePatches, ...fixedPatches, ...linePatches]
const survives = equipped.filter((p) => equalLength(p.probe, p.repl) !== null).length

const profile = {
  hostVersion: version,
  builtFromSha: sha256(buf),
  builtAt: new Date().toISOString(),
  origin: { carriedFrom: carriedVersion, reanchored: false, note: `S1 carried from ${carriedVersion}; S4 必须重锚 ${gone.length} 条死锚` },
  binary: {
    relative: cfg.host.binary,
    size: buf.length,
    sha256: sha256File(cfg.binaryPath),
    maxLine: carried.binary?.maxLine ?? 1400,
    marker: carried.binary?.marker || '**[ARMOR v3]',
  },
  asar: {
    relative: cfg.host.asar,
    size: asar.size,
    sha256: sha256File(cfg.asarPath),
    unpackedCount: asar.unpacked.length,
    defaultsModule: {
      mustContain: spec.mustContain,
      maxCandidates: spec.maxCandidates,
      resolved: hits.length === 1 ? hits[0] : null,
      candidateHits: hits,
      originalConstants: consts,
    },
  },
  blockReplacement: bf.ok ? carried.blockReplacement : (carried.blockReplacement || null),
  sentencePatches,
  fixedPatches,
  linePatches,
  verify: {
    mustVanish: equipped.map((p) => p.probe),
    knownGone: gone,
  },
  stats: {
    entries: (carried.sentencePatches?.length || 0) + (carried.fixedPatches?.length || 0) + (carried.linePatches?.length || 0) + (carried.blockReplacement ? 1 : 0),
    alive: alive.length + (bf.ok ? 1 : 0),
    dead: gone.length + (bf.ok ? 0 : 1),
    fitOk: survives,
    crossLineAnchors: crossLine,
    blockFit: bf,
    coverage: null,
  },
}
profile.stats.coverage = ((alive.length + (bf.ok ? 1 : 0)) / Math.max(1, profile.stats.entries))

const out = profilePath(cfg, version)
ensureDir(join(out, '..'))
writeJson(out, profile)

log.ok('profile written: ' + out)
log.info(`  version=${version} binary=${profile.binary.size}B 存活锚=${alive.length} 死锚=${gone.length} 块=${bf.ok ? 'fit ' + bf.span + 'B' : bf.why}`)
log.info(`  asar=${asar.size}B unpacked=${asar.unpacked.length} defaults=${hits.length === 1 ? hits[0] : 'AMBIGUOUS(' + hits.length + ')'} consts=${consts.length}`)
if (crossLine.length) log.warn('  跨行锚 ' + crossLine.length + ' 条（句级会拍平，需 reanchor 或改行级）')
if (!bf.ok) log.warn('  块补丁不可用：' + bf.why + (bf.need ? `（需要 ${bf.need}B，span ${bf.span}B）` : ''))
