// 把重锚表打进当前版本画像，并对每条先做硬校验（只读宿主）
//
// 用法：node scripts/_apply-reanchor.mjs [--rebuild] [--apply]
// 表在 profiles/_tables/<宿主版本>.reanchor.mjs，缺表就是没活可干
// 不加 --apply 只校验与预报，不写画像。
import { readFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { loadConfig, profilePath } from '../src/util/paths.mjs'
import { readJson, writeJson } from '../src/util/fs.mjs'
import { lineBounds } from '../src/util/bytes.mjs'
import { hostVersion } from '../src/util/paths.mjs'
import { applyAccepted, saveProfile } from '../src/host/reanchor/accept.mjs'
import { getOriginal, originalKeyFor } from '../src/state/backups.mjs'


const cfg = loadConfig()
const apply = process.argv.includes('--apply')
const version = hostVersion(cfg.hostRoot)
const tableUrl = new URL('../profiles/_tables/' + version + '.reanchor.mjs', import.meta.url)
const { ENTRIES } = await import(tableUrl).catch(() => ({ ENTRIES: [] }))
if (!ENTRIES.length) { console.error('没有重锚表：profiles/_tables/' + version + '.reanchor.mjs'); process.exit(2) }
const path = profilePath(cfg, version)
// --rebuild：从 carried 表重新生成画像再打桶（幂等，可反复迭代）
if (process.argv.includes('--rebuild')) {
  rmSync(path, { force: true })
  execFileSync(process.execPath, ['scripts/build-profile.mjs'], { stdio: 'inherit' })
}
const profile = readJson(path, null)
if (!profile) { console.error('no profile: ' + path); process.exit(2) }

// 校验永远对着原件（装甲过的 live 文件里探针已经没了）
const marker = profile?.binary?.marker || '**[ARMOR v3]'
const live = readFileSync(cfg.binaryPath)
const origKey = originalKeyFor(cfg, cfg.binaryPath)
const orig = origKey ? getOriginal(cfg, origKey) : null
const buf = live.includes(Buffer.from(marker, 'utf8')) && orig ? orig.buf : live
console.log(buf === live ? '校验基线：live（未装甲）' : '校验基线：内容寻址原件（已装甲，比对原件）')

const count = (s) => {
  const b = Buffer.from(s, 'utf8')
  let i = 0, n = 0
  for (;;) { const k = buf.indexOf(b, i); if (k < 0) break; n++; i = k + 1 }
  return n
}

const bad = []
const ok = []
const lineSeen = new Map()
let skippedDup = 0
for (const e of ENTRIES) {
  const n = count(e.probe)
  const pb = Buffer.byteLength(e.probe, 'utf8')
  const rb = Buffer.byteLength(e.repl, 'utf8')
  if (!n) { bad.push(`${e.id} 探针不存在: ${JSON.stringify(e.probe)}`); continue }
  if (e.kind === 'line') {
    if (e.probe.includes('\n')) { bad.push(`${e.id} 行级探针含换行`); continue }
    // 行宽：命中点所在行必须放得下 repl
    let i = buf.indexOf(Buffer.from(e.probe, 'utf8')), fit = true, span = 0
    for (; i >= 0; i = buf.indexOf(Buffer.from(e.probe, 'utf8'), i + 1)) {
      const [a, b] = lineBounds(buf, i)
      span = Math.max(span, b - a)
      if (rb > b - a) fit = false
    }
    if (!fit) { bad.push(`${e.id} 行宽放不下 需${rb} 有${span}: ${JSON.stringify(e.probe)}`); continue }
    if (e.repl.includes(e.probe)) { bad.push(`${e.id} repl 里含探针本身，verify 会判没消失`); continue }
  } else {
    if (rb > pb) { bad.push(`${e.id} 放不下 需${rb} 有${pb}: ${JSON.stringify(e.probe)}`); continue }
  }
  // 新锚不能和画像里已有的探针重复（重复就跳过，便于对同一画像重复迭代）
  const dup = [profile.sentencePatches, profile.fixedPatches, profile.linePatches]
    .some((l) => (l || []).some((p) => p.probe === e.probe))
  if (dup) { skippedDup++; continue }
  // oldProbe 必须在 knownGone 里
  if (e.oldProbe && !(profile.verify.knownGone || []).some((g) => (typeof g === 'string' ? g : g.probe) === e.oldProbe)) {
    bad.push(`${e.id} oldProbe 不在 knownGone: ${JSON.stringify(e.oldProbe)}`)
    continue
  }
  // 一个替换换个整行；两条落进同一行会互相吃掉，必须合并成一条
  if (e.kind === 'line') {
    let i = buf.indexOf(Buffer.from(e.probe, 'utf8'))
    for (; i >= 0; i = buf.indexOf(Buffer.from(e.probe, 'utf8'), i + 1)) {
      const [a, b] = lineBounds(buf, i)
      const key = a + '-' + b
      if (lineSeen.has(key) && lineSeen.get(key) !== e.id) {
        bad.push(`${e.id} 与 ${lineSeen.get(key)} 落在同一行，合并成一条`)
      } else lineSeen.set(key, e.id)
    }
    if (bad.length && bad[bad.length - 1].startsWith(String(e.id) + ' ')) continue
  }
  ok.push(e)
}

console.log(`可接受 ${ok.length}/${ENTRIES.length}（已在画像里跳过 ${skippedDup}）`)
for (const b of bad) console.log('  ✗ ' + b)
if (bad.length) { console.log('\n有坏条目，先修表'); process.exit(1) }

const { profile: next, skipped } = applyAccepted(profile, ok)
next.verify.mustVanish = [...new Set(next.verify.mustVanish)]
next.stats.entries = (next.blockReplacement ? 1 : 0) + next.sentencePatches.length + next.fixedPatches.length + next.linePatches.length
next.stats.dead = (next.verify.knownGone || []).length + (next.stats.blockFit?.ok ? 0 : 1)
next.stats.alive = next.stats.entries - next.stats.dead
next.stats.coverage = next.stats.alive / Math.max(1, next.stats.entries)
console.log(`接受 ${ok.length} 条（跳过重复 ${skipped.length}）  条目 ${next.stats.entries} 覆盖 ${next.stats.coverage.toFixed(3)}`)

if (!apply) { console.log('dry-run；加 --apply 写画像'); process.exit(0) }
saveProfile(path, next)
writeJson(path, next)
console.log('画像已写入 ' + path)
