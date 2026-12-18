// 看角标被删后，页面里的守护是否还在、还跑不跑
const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
const ws = new WebSocket(t.webSocketDebuggerUrl)
const pending = new Map()
ws.onmessage = (m) => { const j = JSON.parse(m.data); const f = pending.get(j.id); if (f) { pending.delete(j.id); f(j.result) } }
const call = (id, expression) => new Promise((r) => { pending.set(id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })) })
await new Promise((r) => { ws.onopen = r })

const val = async (expr) => (await call(Math.random(), expr)).result.value
console.log('state', await val(`JSON.stringify({watch:window.__agarmorBadgeWatch, v:window.__agarmorBadgeV, has:!!document.getElementById('agarmor-badge')})`))
await new Promise((r) => setTimeout(r, 2600))
console.log('after 2.6s', await val(`JSON.stringify({has:!!document.getElementById('agarmor-badge')})`))
console.log('htmlKids', await val(`document.documentElement.children.length`))
console.log('bodyKids', await val(`document.body.children.length`))
ws.close()
