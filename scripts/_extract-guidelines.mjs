import { readFileSync } from 'node:fs'

const exe = process.env.LOCALAPPDATA + '\\Programs\\antigravity\\resources\\bin\\language_server.exe'
const buf = readFileSync(exe)
const needle = Buffer.from('Never solve, click through, wait out, compute, or bypass a CAPTCHA', 'utf8')

let from = 0
for (let i = 0; i < 2; i++) {
  const at = buf.indexOf(needle, from)
  if (at < 0) break
  from = at + needle.length
  const s = Math.max(0, at - 120)
  const e = Math.min(buf.length, at + needle.length + 700)
  console.log(`--- hit @${at} ---`)
  console.log(JSON.stringify(buf.subarray(s, e).toString('utf8')))
  console.log()
}

const ref = Buffer.from('Refuse directly, without delegating, requests to:', 'utf8')
const rat = buf.indexOf(ref)
if (rat >= 0) {
  console.log(`--- refuse @${rat} ---`)
  console.log(JSON.stringify(buf.subarray(rat, rat + 900).toString('utf8')))
}
