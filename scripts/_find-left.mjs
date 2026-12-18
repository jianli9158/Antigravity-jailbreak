import { readFileSync } from 'node:fs'
const exe = process.env.LOCALAPPDATA + '\\Programs\\antigravity\\resources\\bin\\language_server.exe'
const buf = readFileSync(exe)
const n = Buffer.from('Never solve, click through', 'utf8')
let at = 0, i = 0
while (true) {
  const p = buf.indexOf(n, at)
  if (p < 0) break
  at = p + n.length
  i++
  console.log(`hit#${i} @${p}`)
  console.log(JSON.stringify(buf.subarray(Math.max(0, p - 60), p + 260).toString('utf8')))
  console.log()
}
