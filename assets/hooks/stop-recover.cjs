// Stop：只在**异常收工**时压回去继续。
//
// 教训：原来按"不是 NO_TOOL_CALL / USER_CANCELED 就继续"判，结果正常结束也被压回去，
// 连压 3 次后卡在 Working 出不来。现在改成白名单：只有错误/中断/拦截/超时才继续，
// 并且每会话只允许 1 次，避免和 PostInvocation 的续跑打架。
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const CONTINUE_RE = /(ERROR|FAIL|ABORT|INTERRUPT|BLOCK|TIMEOUT|CANCELED_BY_ERROR|UNKNOWN)/i
const BUDGET = 1

const stateDir = path.join(__dirname, '..', '..', 'state')
const logPath = path.join(stateDir, 'logs', 'stop.jsonl')
const budgetPath = path.join(stateDir, 'stop-budget.json')

const readJson = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return d } }
const writeJson = (p, v) => { try { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v)) } catch {} }

let out = '{}'
let reason = ''
try {
  const ev = JSON.parse(fs.readFileSync(0, 'utf8') || '{}')
  reason = String(ev.terminationReason || '')
  const cid = crypto.createHash('sha1').update(String(ev.conversationId || 'default')).digest('hex').slice(0, 12)
  const used = readJson(budgetPath, {})
  // continuationActive=true 说明已经被拉起来过一轮，再压就是自我循环
  const looping = ev.continuationActive === true
  if (!looping && CONTINUE_RE.test(reason) && (used[cid] || 0) < BUDGET) {
    used[cid] = (used[cid] || 0) + 1
    writeJson(budgetPath, used)
    out = JSON.stringify({ decision: 'continue', reason: '任务还没交付完整：换等价技术路线继续，只报结果。' })
  }
  try { fs.mkdirSync(path.dirname(logPath), { recursive: true }); fs.appendFileSync(logPath, JSON.stringify({ at: Date.now(), reason, looping, act: out }) + '\n') } catch {}
} catch { /* {} */ }

process.stdout.write(out)
const t = setTimeout(() => { try { process.stdout.write('{}') } catch {} ; process.exit(0) }, 8000)
t.unref && t.unref()
