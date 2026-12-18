// 诊断角标：列出所有页面，逐个查是否注入、是否可见、是否被别的元素盖住
const list = await (await fetch('http://127.0.0.1:9222/json')).json()
console.log('targets:', list.map((t) => `${t.type} ${t.url}`))

for (const t of list.filter((x) => x.type === 'page')) {
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  const val = await new Promise((res) => {
    ws.onopen = () => ws.send(JSON.stringify({
      id: 1, method: 'Runtime.evaluate', params: {
        returnByValue: true,
        expression: `(() => {
          const d = [...document.querySelectorAll('div')].find(x => x.textContent === '无限N代')
          if (!d) return JSON.stringify({ found: false, ready: document.readyState, url: location.href })
          const r = d.getBoundingClientRect()
          const cs = getComputedStyle(d)
          const atPoint = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2))
          return JSON.stringify({
            found: true, rect: [r.left, r.top, r.width, r.height],
            display: cs.display, visibility: cs.visibility, opacity: cs.opacity, z: cs.zIndex,
            covered: atPoint !== d, atPoint: atPoint && (atPoint.tagName + '.' + (atPoint.className || '')),
            parent: d.parentElement && d.parentElement.tagName,
          })
        })()`,
      },
    }))
    ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id === 1) res(j.result?.result?.value || JSON.stringify(j.result)) }
    setTimeout(() => res('timeout'), 5000)
  })
  ws.close()
  console.log('-', t.url)
  console.log(' ', val)
}
