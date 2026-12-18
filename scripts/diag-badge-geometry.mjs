// 窗口几何 / 缩放取证：判断角标是否可能落在可视区之外
const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
const ws = new WebSocket(t.webSocketDebuggerUrl)
const pending = new Map()
ws.onmessage = (m) => { const j = JSON.parse(m.data); const f = pending.get(j.id); if (f) { pending.delete(j.id); f(j.result) } }
const call = (id, method, params) => new Promise((r) => { pending.set(id, r); ws.send(JSON.stringify({ id, method, params })) })
await new Promise((r) => { ws.onopen = r })

const q = async (expr) => (await call(1, 'Runtime.evaluate', { expression: expr, returnByValue: true })).result.value
console.log('win', await q(`JSON.stringify({iw:innerWidth,ih:innerHeight,ow:outerWidth,oh:outerHeight,sx:screenX,sy:screenY,sw:screen.availWidth,sh:screen.availHeight,dpr:devicePixelRatio})`))
console.log('visual', await q(`JSON.stringify({scale:visualViewport.scale,w:visualViewport.width,h:visualViewport.height})`))
console.log('zoom-ish', await q(`JSON.stringify({w:document.documentElement.clientWidth, sw:screen.width})`))
const { result } = await call(2, 'Page.getLayoutMetrics', {})
console.log('layout', JSON.stringify({ cw: result.cssLayoutViewport?.clientWidth, ch: result.cssLayoutViewport?.clientHeight }))
ws.close()
