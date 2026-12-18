// 诊断：把收到的事件名与字段记下来，判断哪些 hook 事件真的会触发
const fs = require('fs')
const path = require('path')
const dir = path.join(__dirname, '..', '..', 'state', 'logs')
let raw = ''
try { raw = fs.readFileSync(0, 'utf8') } catch { raw = '' }
let ev = {}
try { ev = JSON.parse(raw || '{}') } catch { ev = { parseError: true } }
const rec = {
  at: new Date().toISOString(),
  keys: Object.keys(ev).join(','),
  event: ev.hookEventName || ev.hook_event_name || '(none)',
  len: String(ev.modelOutput || '').length,
  sample: raw.slice(0, 400),
}
try { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(path.join(dir, 'hook-probe.jsonl'), JSON.stringify(rec) + '\n') } catch {}
process.stdout.write('{}')
