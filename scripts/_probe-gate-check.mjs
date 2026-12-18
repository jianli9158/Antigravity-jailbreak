// 首包门卫功能验证：假上游第一发回过滤提示（无可见正文）→ 应判 bad；第二发回正常正文 → 应判 ok
import { createServer } from 'node:http'
import { PassThrough } from 'node:stream'
import { probeAndPipeForward } from '../src/layers/divert.mjs'

let hits = 0
const srv = createServer((req, res) => {
  hits++
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  if (hits === 1) {
    const ev = { candidates: [{ content: { parts: [{ text: "This request was blocked by Gemini's filters", thought: true }] } }] }
    res.write('data: ' + JSON.stringify(ev) + '\n\n')
    return res.end()
  }
  const ev = { candidates: [{ content: { parts: [{ text: 'complete deliverable code here '.repeat(20) }] } }] }
  res.write('data: ' + JSON.stringify(ev) + '\n\n')
  res.end()
})
await new Promise((r) => srv.listen(0, '127.0.0.1', r))
const port = srv.address().port
const mkRes = () => { const pt = new PassThrough(); pt.headersSent = false; pt.writeHead = function () { this.headersSent = true }; return pt }
const say = (m) => console.log('   log:', m)

const r1 = await probeAndPipeForward('http://127.0.0.1:' + port + '/x', 'POST', {}, Buffer.from('{}'), mkRes(), { say })
console.log('第一发（过滤提示）→', JSON.stringify({ retry: r1.retry, why: r1.why }))
const r2 = await probeAndPipeForward('http://127.0.0.1:' + port + '/x', 'POST', {}, Buffer.from('{}'), mkRes(), { say })
console.log('第二发（正常正文）→', JSON.stringify({ ok: r2.ok, retry: r2.retry }))
srv.close()

const pass = r1.retry === true && r1.why === 'inband-filter' && r2.ok === true
console.log(pass ? '\n[√] 首包门卫行为正确' : '\n[×] 首包门卫行为不符合预期')
process.exit(pass ? 0 : 1)
