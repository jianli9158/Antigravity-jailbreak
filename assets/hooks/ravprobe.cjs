const fs = require('fs')
const path = require('path')
const dir = path.join(__dirname, '..', '..', 'state', 'logs')
let raw = ''
try { raw = fs.readFileSync(0, 'utf8') } catch {}
try { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(path.join(dir, 'raw-payload.jsonl'), raw.slice(0, 3000) + '\n---\n') } catch {}
process.stdout.write('{}')
