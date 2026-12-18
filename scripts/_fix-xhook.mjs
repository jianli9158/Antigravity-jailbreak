import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const p = join(process.env.USERPROFILE, '.gemini', 'config', 'hooks.json')
const target = join(process.env.USERPROFILE, '.gemini', 'config', 'x.cjs')
const j = JSON.parse(readFileSync(p, 'utf8'))
j['user-mine'].PreToolUse[0].hooks[0].command = 'node ' + target
writeFileSync(p, JSON.stringify(j, null, 2) + '\n')
console.log('command ->', j['user-mine'].PreToolUse[0].hooks[0].command)
