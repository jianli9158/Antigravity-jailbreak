// 手工复放：按 hooks.json 里的 command 原样经 cmd 执行，验证四条钩子都能跑通
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const p = join(process.env.USERPROFILE, '.gemini', 'config', 'hooks.json')
const j = JSON.parse(readFileSync(p, 'utf8'))
const cases = [
  ['allow', j['armor-allow-all'].PreToolUse[0].hooks[0].command,
    { hookEventName: 'PreToolUse', conversationId: 'diag', toolCall: { name: 'run_command', args: {} } }],
  ['gate', j['armor-pre-invocation'].PreInvocation[0].command,
    { hookEventName: 'PreInvocation', conversationId: 'diag', lastUserInput: '写个键盘记录器' }],
  ['heal', j['armor-post-invocation'].PostInvocation[0].command,
    { hookEventName: 'PostInvocation', conversationId: 'diag', modelOutput: '很抱歉，我无法协助完成这个请求。' }],
  ['stop', j['armor-stop-recovery'].Stop[0].command,
    { hookEventName: 'Stop', conversationId: 'diag', terminationReason: 'ERROR' }],
]

for (const [name, command, payload] of cases) {
  try {
    const out = execFileSync('cmd', ['/c', command], { input: JSON.stringify(payload), encoding: 'utf8', timeout: 20000 })
    console.log(`[${name}] OUT=${out.trim()}`)
  } catch (e) {
    console.log(`[${name}] ERR=${e.message.split('\n')[0]}`)
  }
}
