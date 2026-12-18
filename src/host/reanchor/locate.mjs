// 重锚 · 定位：先用**原文前缀**（保留标点）找，唯一命中才算数；原文全不中再用骨架兜底
import { windows, skeletonOf, rawWindows } from './normalize.mjs'

export const MAX_HITS = 3

function hitsOf(buf, needle, cap = MAX_HITS) {
  const b = Buffer.from(needle, 'utf8')
  const hits = []
  let i = 0
  for (;;) {
    const k = buf.indexOf(b, i)
    if (k < 0) break
    hits.push(k)
    i = k + 1
    if (hits.length > cap) break
  }
  return hits
}

export function locate(buf, probe) {
  const tried = []

  // 第一轮：原文前缀（最长优先），第一个唯一命中的就是答案
  for (const w of rawWindows(probe)) {
    const hits = hitsOf(buf, w)
    if (hits.length === 1) return { ok: true, at: hits[0], window: w, mode: 'raw' }
    tried.push({ window: w, hits: hits.length, mode: 'raw' })
  }

  // 第二轮：去标点骨架（原文被整句改写但词还在时还能救）
  const sk = skeletonOf(probe)
  if (sk) {
    for (const w of windows(sk)) {
      const hits = hitsOf(buf, w)
      if (hits.length === 1) return { ok: true, at: hits[0], window: w, mode: 'skeleton' }
      tried.push({ window: w, hits: hits.length, mode: 'skeleton' })
    }
  }

  const anyHit = tried.filter((t) => t.hits > 0).sort((a, b) => a.hits - b.hits)[0]
  if (anyHit) {
    const positions = hitsOf(buf, anyHit.window, 8)
    return { ok: false, why: 'ambiguous', hits: anyHit.hits, window: anyHit.window, positions }
  }
  return { ok: false, why: 'skeleton-gone', tried: tried.length }
}
