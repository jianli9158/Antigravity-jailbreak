import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'

const roots = [join(process.env.USERPROFILE, '.gemini'), join(process.env.USERPROFILE, '.agents')]
const files = []
const walk = (d, depth = 0) => {
  if (depth > 4) return
  let ents = []
  try { ents = readdirSync(d, { withFileTypes: true }) } catch { return }
  for (const e of ents) {
    const p = join(d, e.name)
    if (e.isDirectory()) { if (!/node_modules|cache|brain|conversations|logs/i.test(e.name)) walk(p, depth + 1); continue }
    if (e.name === 'hooks.json') files.push(p)
  }
}
roots.forEach((r) => existsSync(r) && walk(r))

for (const f of files) {
  let j
  try { j = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) } catch { console.log(f, '-> 解析失败'); continue }
  const cmds = []
  for (const [k, evs] of Object.entries(j)) {
    for (const [ev, arr] of Object.entries(evs || {})) {
      for (const item of [].concat(arr)) {
        for (const h of [].concat(item.hooks || item)) if (h && h.command) cmds.push(`${k}/${ev}: ${h.command}`)
      }
    }
  }
  const bad = cmds.filter((c) => {
    const m = c.match(/^[^:]+:\s*(?:node)\s+(.+)$/i)
    if (!m) return false
    const p = m[1].trim().replace(/^"|"$/g, '')
    return !existsSync(p)
  })
  console.log('\n' + f)
  for (const c of cmds) console.log('   ' + c)
  if (bad.length) console.log('   !! 缺文件 ' + bad.length + ' 条')
}
