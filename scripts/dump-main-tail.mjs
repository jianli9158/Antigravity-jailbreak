// 打印 asar 内 dist/main.js 的尾部，确认注入块真的在文件里
import { openAsar, readEntry } from '../src/host/asar/read.mjs'
import { join } from 'node:path'

const path = join(process.env.LOCALAPPDATA, 'Programs', 'antigravity', 'resources', 'app.asar')
const a = openAsar(path)
const text = readEntry(a, '/dist/main.js')?.toString('utf8') || ''
const marks = [...text.matchAll(/\/\* agarmor-badge v\d \*\//g)].map((m) => m[0])
console.log('size', text.length, 'marks', marks)
console.log('--- tail 900 ---')
console.log(text.slice(-900))
