import { BADGE_JS } from '../src/layers/badge.mjs'

const v = BADGE_JS.match(/const V = \d+/)
console.log('V in BADGE_JS:', v ? v[0] : 'none')
console.log('has createElement img:', BADGE_JS.includes("createElement('img')"))
console.log('has LOGO const:', /const LOGO = "data:image/.test(BADGE_JS))
const i = BADGE_JS.indexOf('ensureWatermark')
console.log('--- ensureWatermark 片段 ---')
console.log(BADGE_JS.slice(i - 40, i + 720))
