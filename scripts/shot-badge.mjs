// 像素级取证：截当前页存 PNG，并打印角标 rect
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const t = list.find((x) => x.type === 'page' && String(x.url).includes('127.0.0.1'))
if (!t) { console.log('no page'); process.exit(1) }

const ws = new WebSocket(t.webSocketDebuggerUrl)
const pending = new Map()
ws.onmessage = (m) => {
  const j = JSON.parse(m.data)
  const fn = pending.get(j.id)
  if (fn) { pending.delete(j.id); fn(j.result) }
}
const call = (id, method, params) => new Promise((r) => { pending.set(id, r); ws.send(JSON.stringify({ id, method, params })) })
await new Promise((r) => { ws.onopen = r })

const evaled = await call(1, 'Runtime.evaluate', {
  expression: `JSON.stringify((() => { const d = document.getElementById('agarmor-badge'); if (!d) return null; const r = d.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })())`,
  returnByValue: true,
})
const rect = JSON.parse(evaled.result.value || 'null')
if (!rect) { console.log('badge-missing'); process.exit(1) }

const shot = await call(2, 'Page.captureScreenshot', { format: 'png' })
const out = join(tmpdir(), 'agarmor-badge-shot.png')
writeFileSync(out, Buffer.from(shot.data, 'base64'))
ws.close()
console.log(JSON.stringify({ png: out, rect }))
