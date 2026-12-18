import { readFileSync, writeFileSync } from 'node:fs'

const p = 'tests/divert.test.mjs'
let s = readFileSync(p, 'utf8')
const body = "body: JSON.stringify({ request: { contents: [{ role: 'user', parts: [{ text: 'x' }] }] } })"
s = s.split("body: '{}'").join(body)
writeFileSync(p, s)
console.log('sameModel bodies fixed:', s.includes('role: \'user\''))
