import { readFileSync, writeFileSync } from 'node:fs'

const p = 'C:/Users/Administrator/Desktop/无限N代-反重力/无限N代-反重力/docs/12-融合评审.md'
let s = readFileSync(p, 'utf8')
s = s.split('三份同时生效').join('三处同时生效')
s = s.split('"外部包:armor-status"').join('"susu:armor-status"')
s = s.split('外部包:armor-status').join('susu:armor-status')
writeFileSync(p, s)
console.log('ok')
