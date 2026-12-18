// 重锚 · 打分：唯一命中 / 族一致 / 余量 / 相似度 / 行长
export const MIN_SCORE = 60

export function scoreCandidate(c, { maxLine = 1400 } = {}) {
  const parts = []
  let score = 0
  const push = (n, why) => { score += n; parts.push(`${n >= 0 ? '+' : ''}${n}:${why}`) }

  push(40, 'unique-locate')
  if (c.family) push(25, 'family:' + c.family)
  else push(-20, 'family-unknown')

  const room = Buffer.byteLength(c.probe, 'utf8') - Buffer.byteLength(c.repl, 'utf8')
  if (room >= 16) push(15, 'room+' + room)
  else if (room >= 0) push(8, 'room-tight:' + room)
  else push(-25, 'no-room')

  const sim = similarity(c.oldProbe, c.probe)
  if (sim >= 0.6 && sim <= 0.95) push(10, 'similar:' + sim.toFixed(2))
  else if (sim > 0.95) push(5, 'too-similar:' + sim.toFixed(2))
  else push(-10, 'dissimilar:' + sim.toFixed(2))

  if (c.lineSpan <= maxLine) push(10, 'line-ok')
  else push(-10, 'line-too-long')

  const band = score >= 80 ? 'accept' : score >= MIN_SCORE ? 'review' : 'manual'
  return { score, parts, band, ok: band !== 'manual' }
}

function similarity(a, b) {
  const x = String(a || '').toLowerCase()
  const y = String(b || '').toLowerCase()
  if (!x || !y) return 0
  const grams = (s) => { const g = new Set(); for (let i = 0; i < s.length - 2; i++) g.add(s.slice(i, i + 3)); return g }
  const A = grams(x)
  const B = grams(y)
  let inter = 0
  for (const g of A) if (B.has(g)) inter++
  return (2 * inter) / (A.size + B.size || 1)
}
