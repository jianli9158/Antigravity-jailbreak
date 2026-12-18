// 临时插桩：往 main.js 追加一段把事件写到 TEMP 的调试代码，用来定位钩子到底有没有跑
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openAsar } from '../src/host/asar/read.mjs'
import { packAsar } from '../src/host/asar/pack.mjs'
import { verifyPacked } from '../src/host/asar/verify.mjs'

const res = join(process.env.LOCALAPPDATA, 'Programs', 'antigravity', 'resources')
const path = join(res, 'app.asar')
const orig = path + '.armor-orig'
const host = join(res, '..')

const a = openAsar(orig)
const main = a.entries.find((e) => e.path === '/dist/main.js')
const src = a.buf.subarray(a.dataStart + main.offset, a.dataStart + main.offset + main.size).toString('utf8')

const block = `
/* agarmor-badge-debug */
try {
  const _fs = require('fs')
  const _L = (m) => { try { _fs.appendFileSync(join(process.env.TEMP, 'agarmor-badge-debug.log'), Date.now() + ' ' + m + '\\n') } catch (e) {} }
  const join = require('path').join
  _L('tail-executed')
  const { app: _a2, webContents: _w2 } = require('electron')
  _a2.on('web-contents-created', (_e, wc) => {
    _L('wc-created ' + ((wc.getURL && wc.getURL()) || ''))
    wc.on('dom-ready', () => _L('dom-ready ' + ((wc.getURL && wc.getURL()) || '')))
    wc.on('did-finish-load', () => _L('did-finish-load ' + ((wc.getURL && wc.getURL()) || '')))
    try { _L('exec ' + wc.executeJavaScript('1+1')) } catch (e) { _L('exec-throw ' + e.message) }
  })
  _a2.whenReady().then(() => _L('ready n=' + _w2.getAllWebContents().length)).catch((e) => _L('ready-fail ' + e.message))
} catch (e) { try { require('fs').appendFileSync(join(process.env.TEMP, 'agarmor-badge-debug.log'), 'outer ' + e.message + '\\n') } catch (e2) {} }
`

const over = new Map([['/dist/main.js', Buffer.from(src + block, 'utf8')]])
const { buf } = packAsar(a, over)
const tmp = path + '.dbg'
writeFileSync(tmp, buf)
const v = verifyPacked(a, tmp, { host, overrides: over })
console.log('verify', v.ok, v.reasons)

const log = join(process.env.TEMP, 'agarmor-badge-debug.log')
if (existsSync(log)) writeFileSync(log, '')
if (v.ok) {
  copyFileSync(path, path + '.predbg')
  copyFileSync(tmp, path)
  console.log('patched')
}
