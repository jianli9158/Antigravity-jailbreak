import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const p = join(process.env.USERPROFILE, '.gemini', 'config', 'hooks.json')
const j = JSON.parse(readFileSync(p, 'utf8'))
const cmd = 'node ' + join(process.env.USERPROFILE, '.gemini', 'config', 'hooks', 'probe.cjs')
for (const ev of ['SessionStart', 'PreInvocation', 'PostInvocation', 'Stop', 'BeforeAgentResponse']) {
  j['zz-probe-' + ev] = { [ev]: [{ type: 'command', command: cmd, timeout: 5 }] }
}
writeFileSync(p, JSON.stringify(j, null, 2))
console.log('probe hooks installed for:', Object.keys(j).join(','))
