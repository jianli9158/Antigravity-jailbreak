// 重锚 · 接受：写回画像（旧的进 knownGone 记录位，新的进表并加进 mustVanish）
import { existsSync } from 'node:fs'
import { copyAtomic, writeJson } from '../../util/fs.mjs'

export function applyAccepted(profile, accepted) {
  const next = JSON.parse(JSON.stringify(profile))
  next.sentencePatches ||= []
  next.fixedPatches ||= []
  next.linePatches ||= []
  next.verify ||= { mustVanish: [], knownGone: [] }
  next.verify.mustVanish ||= []
  next.verify.knownGone ||= []

  const skipped = []
  for (const c of accepted) {
    // 三类各回各家：fixed 归 fixedPatches（B 趟），只有 line 才进 linePatches，其余按句级
    const target = c.kind === 'line' ? next.linePatches
      : c.kind === 'fixed' ? (next.fixedPatches ||= [])
        : next.sentencePatches
    if (target.some((p) => p.probe === c.probe)) { skipped.push({ id: c.id, why: 'duplicate' }); continue }
    target.push({ probe: c.probe, repl: c.repl })
    next.verify.mustVanish.push(c.probe)
  }

  // 被重锚的旧锚：从 knownGone 里撤掉（已经重新有主）
  const acceptedOld = new Set(accepted.map((c) => c.oldProbe))
  next.verify.knownGone = next.verify.knownGone.filter((g) => !acceptedOld.has(typeof g === 'string' ? g : g.probe))
  next.origin = { ...(next.origin || {}), reanchored: true, at: new Date().toISOString() }
  return { profile: next, skipped }
}

export function saveProfile(path, profile) {
  if (existsSync(path)) copyAtomic(path, path + '.bak')
  writeJson(path, profile)
  return path
}
