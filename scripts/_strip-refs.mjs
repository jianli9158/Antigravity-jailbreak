import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = 'C:/Users/Administrator/Desktop/无限N代-反重力/无限N代-反重力'

// 从长到短，先把带作者/仓库名的整串换掉，再收零散词
const MAP = [
  ['antigravity-armor-break', '早期实现 B'],
  ['antigravity-armor', '早期实现 A'],
  ['agy-studio', '早期产品壳'],
  ['susu-反重力全破', '外部包'],
  ['反重力破 v4.5', '外部包'],
  ['91 MEMBER v4.5', '执行规约'],
  ['coldbrew-breakout', '执行规约插件'],
  ['（JeffYu55 / 后续改造者）', ''],
  ['JeffYu55', ''],
  ['minglong142857-web', ''],
  ['cqqybrn', ''],
  ['dsh-armor', '宿主补丁集'],
  ['dsh-purge', '旧补丁集'],
  ['三份参考', '此前做法'],
  ['三仓', '既有实现'],
  ['参考包', '外部包'],
  ['参考项目', '早期实现'],
  ['参考实现', '既有实现'],
  ['参考表', '携带表'],
  ['susu 包', '外部包'],
  ['susu', '外部包'],
]

const files = []
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (/node_modules|state|logs|dist|\.git/.test(e.name)) continue
    const p = join(d, e.name)
    if (e.isDirectory()) { walk(p); continue }
    if (/\.(md|txt|ps1)$/i.test(e.name)) files.push(p)
  }
}
walk(root)
files.push(join(root, 'README.md'), join(root, '使用说明.txt'), join(root, 'install.ps1'))

const touched = []
for (const p of new Set(files)) {
  let t
  try { t = readFileSync(p, 'utf8') } catch { continue }
  const before = t
  for (const [a, b] of MAP) t = t.split(a).join(b)
  if (t === before) continue
  writeFileSync(p, t)
  touched.push(p.replace(root + '/', ''))
}
console.log('改动文件：\n' + touched.join('\n'))
