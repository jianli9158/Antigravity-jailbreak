import { createServer } from 'node:http'
import { forward } from '../src/layers/divert.mjs'

const s = createServer(() => { /* 永不回包 */ })
await new Promise((r) => s.listen(0, '127.0.0.1', r))
const port = s.address().port
const t = Date.now()
try {
  await forward('http://127.0.0.1:' + port + '/x', 'POST', {}, Buffer.from('{}'), 300)
  console.log('resolved?')
} catch (e) {
  console.log('rejected:', e.message, 'in', Date.now() - t, 'ms')
}
s.closeAllConnections?.(); s.close()
