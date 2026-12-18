// 临时工具：在宿主 exe 里按关键词打印上下文（latin1，避免编码炸）
// 用法：node scripts/_grep-exe.mjs "<关键词>" [前后字节=130] [最多几处=6]
import { readFileSync } from 'node:fs'
import { loadConfig } from '../src/util/paths.mjs'

const cfg = loadConfig()
const buf = readFileSync(cfg.binaryPath)
const t = buf.toString('latin1')
const needles = process.argv.slice(2, -2)
const pad = Number(process.argv[process.argv.length - 2] || 130)
const max = Number(process.argv[process.argv.length - 1] || 6)
const keys = needles.length ? needles : []
for (const k of keys) {
  let i = -1, n = 0
  console.log('\n##### ' + k)
  while ((i = t.indexOf(k, i + 1)) >= 0 && n < max) {
    n++
    console.log('  @' + i + ' ' + JSON.stringify(t.slice(Math.max(0, i - pad), i + pad * 2).replace(/\r/g, '')))
  }
  if (!n) console.log('  (not found)')
}
