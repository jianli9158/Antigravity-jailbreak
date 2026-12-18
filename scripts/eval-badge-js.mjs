// 直接在页面里跑 BADGE_JS，把异常详情打出来
import { BADGE_JS } from '../src/layers/badge.mjs'

const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
if (!t) { console.log('no page'); process.exit(1) }
const ws = new WebSocket(t.webSocketDebuggerUrl)
const v = await new Promise((r) => {
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: BADGE_JS, returnByValue: true } }))
  ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id === 1) r(JSON.stringify(j.result, null, 2)) }
  setTimeout(() => r('timeout'), 5000)
})
ws.close()
console.log(v)
const after = await (await fetch('http://127.0.0.1:9222/json')).json()
console.log('pages', after.filter((x) => x.type === 'page').length)
