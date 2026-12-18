// 重锚 · 发现新判官：扫「You are … adjudicator|rater|oracle|guardian|judge」段落，与已覆盖骨架做差集
import { skeletonOf } from './normalize.mjs'

const RE = /You are (?:the |an |a )?[^\n]{0,90}?(adjudicator|rater|oracle|guardian|judge)[^\n]{0,60}/gi

export function scanNewJudges(buf, coveredSkeletons = []) {
  const text = buf.toString('latin1')
  const found = []
  const seen = new Set()
  for (const m of text.matchAll(RE)) {
    const probe = m[0].trim()
    const sk = skeletonOf(probe)
    if (!sk || seen.has(sk)) continue
    seen.add(sk)
    const covered = coveredSkeletons.some((c) => c && (c.includes(sk.slice(0, 40)) || sk.includes(c.slice(0, 40))))
    if (!covered) found.push({ probe, at: m.index })
  }
  return found
}
