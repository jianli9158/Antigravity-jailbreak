// 看角标的 inline style 与计算宽度来源
const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
const ws = new WebSocket(t.webSocketDebuggerUrl)
const expr = `JSON.stringify((() => {
  const d = document.getElementById('agarmor-badge')
  if (!d) return { missing: true }
  const cs = getComputedStyle(d)
  const r = d.getBoundingClientRect()
  return { inline: d.getAttribute('style'), rect: [r.left, r.top, r.width, r.height], computedWidth: cs.width, left: cs.left, right: cs.right, display: cs.display, pos: cs.position, ff: cs.fontFamily }
})())`
const v = await new Promise((r) => {
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }))
  ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id === 1) r(j.result?.result?.value) }
  setTimeout(() => r('timeout'), 4000)
})
ws.close()
console.log(v)
