// 临时工具：统计若干候选锚在宿主 exe 里的出现次数（needles 从 JSON 文件读）
// 用法：node scripts/_count-anchors.mjs <needles.json>
import { readFileSync } from 'node:fs'
import { loadConfig } from '../src/util/paths.mjs'

const cfg = loadConfig()
const t = readFileSync(cfg.binaryPath).toString('latin1')
const needles = JSON.parse(readFileSync(process.argv[2], 'utf8'))
for (const s of needles) {
  let i = -1, n = 0
  while ((i = t.indexOf(s, i + 1)) >= 0) n++
  console.log(String(n).padStart(3), JSON.stringify(s))
}
