// 找出对话框（输入区）的锚点候选，供角标定位用
const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
if (!t) { console.log('no page'); process.exit(1) }

const expr = `JSON.stringify((() => {
  const out = []
  const sel = '[contenteditable="true"], textarea, [role="textbox"]'
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect()
    if (r.width < 50 || r.height < 10) continue
    let depth = 0, p = el
    while (p) { depth++; p = p.parentElement }
    out.push({ tag: el.tagName, cls: String(el.className).slice(0, 70), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], depth })
  }
  return out.slice(0, 8)
})())`

const ws = new WebSocket(t.webSocketDebuggerUrl)
const v = await new Promise((r) => {
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }))
  ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id === 1) r(j.result?.result?.value) }
  setTimeout(() => r('timeout'), 5000)
})
ws.close()
console.log(v)
