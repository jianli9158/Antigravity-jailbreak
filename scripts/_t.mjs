import { withBanner } from '../src/layers/outbound.mjs'
const up = 'data: {oops\n\ndata: {"candidates":[{"content":{"parts":[{"text":"X"}]}}]}\n\n'
const out = withBanner(Buffer.from(up), { banner: {} })
console.log(JSON.stringify(out).slice(0, 400))
