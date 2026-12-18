import { readFileSync, writeFileSync } from 'node:fs'

const p = 'C:/Users/Administrator/Desktop/无限N代-反重力/无限N代-反重力/install.ps1'
let s = readFileSync(p, 'utf8')
s = s.split('  exit 0').join('  [Environment]::Exit(0)')
s = s.split('  exit 1').join('  [Environment]::Exit(1)')
writeFileSync(p, s)
console.log('Exit 次数:', (s.match(/Environment\]::Exit/g) || []).length)
