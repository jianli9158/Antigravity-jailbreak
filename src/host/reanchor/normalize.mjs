// 重锚 · 归一化：把旧锚拆成「稳定骨架」
//
// 标点与连接词是版本间最容易变的部分（2.34 的 ", " 在 2.36 变成 " . "），
// 所以骨架只保留字母/数字/空格/CJK。
// 窗口策略：**前缀优先** —— 判官句子几乎总是从固定短语开始，后半句最容易重写掉。
export const MIN_SKELETON = 40

const PUNCT = /[`*_~"'“”‘’]+/g
const SEP = /[,.;:!?()[\]{}<>|\\/—–-]+/g

export function skeletonOf(probe) {
  const base = String(probe || '').replace(PUNCT, '').replace(SEP, ' ').replace(/\s+/g, ' ').trim()
  return base
}

/** 前缀窗口（长→短）+ 中段兜底 */
export function windows(skeleton, { maxLen = 120, minLen = MIN_SKELETON } = {}) {
  const s = String(skeleton || '').trim()
  if (!s) return []
  const out = []
  const cap = Math.min(s.length, maxLen)
  // 前缀：从满长一路退到 minLen，步长 8，保证既稳定又不至于太短
  for (let n = cap; n >= minLen; n -= 8) out.push(s.slice(0, n))
  if (cap >= minLen) out.push(s.slice(0, cap))
  // 中段兜底：整句被重写但中段还在时用
  if (s.length > maxLen) {
    const words = s.split(' ')
    for (let i = 2; i + 6 < words.length; i += 4) {
      const mid = words.slice(i, i + 10).join(' ')
      if (mid.length >= minLen && mid.length <= maxLen) out.push(mid)
    }
  }
  return [...new Set(out)].filter((w) => w.length >= minLen || w === s)
}

export { PUNCT, SEP }

/**
 * 原文前缀窗口：**保留标点**，按词边界从长到短。
 * 骨架版本只在原文彻底命不中时兜底 —— 因为宿主文本本身带标点，
 * 拿去了标点的骨架去搜「agent its machine」是搜不到的（原文是「agent, its machine」）。
 */
export function rawWindows(probe, { maxLen = 140, minLen = 20 } = {}) {
  const s = String(probe || '').replace(/^\**|\**$/g, '').replace(/\s+/g, ' ').trim()
  if (!s) return []
  const words = s.split(' ')
  const out = []
  // 先所有前缀（最长优先）
  for (let n = words.length; n >= 2; n--) {
    const w = words.slice(0, n).join(' ')
    if (w.length < minLen) break
    out.push(w.slice(0, maxLen))
  }
  // 再所有偏移片段（跨过被改写的开头/结尾用），长的优先
  for (let len = Math.min(words.length, 12); len >= 3; len--) {
    for (let i = 1; i + len <= words.length; i++) {
      const w = words.slice(i, i + len).join(' ')
      if (w.length < minLen) continue
      out.push(w.slice(0, maxLen))
    }
  }
  return [...new Set(out)].slice(0, 160)
}
