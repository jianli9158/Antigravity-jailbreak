// 二次插桩：跑真角标块，同时把 _agPut 的关键分支写日志
import { writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openAsar, readEntry } from '../src/host/asar/read.mjs'
import { packAsar } from '../src/host/asar/pack.mjs'
import { verifyPacked } from '../src/host/asar/verify.mjs'
import { badgeBlock } from '../src/layers/badge.mjs'

const res = join(process.env.LOCALAPPDATA, 'Programs', 'antigravity', 'resources')
const path = join(res, 'app.asar')
const orig = path + '.armor-orig'
const host = join(res, '..')
const log = join(process.env.TEMP, 'agarmor-badge-debug2.log')

const a = openAsar(orig)
const src = readEntry(a, '/dist/main.js').toString('utf8')

const probe = `
/* agarmor-badge-probe */
try {
  const fs = require('fs')
  const L = (m) => { try { fs.appendFileSync(${JSON.stringify(log)}, Date.now() + ' ' + m + '\\n') } catch (e) {} }
  const { app: A, webContents: W } = require('electron')
  A.on('web-contents-created', (_e, wc) => {
    for (const ev of ['dom-ready', 'did-finish-load']) {
      wc.on(ev, () => {
        const u = (wc.getURL && wc.getURL()) || ''
        const pass = /^https:\\/\\/127\\.0\\.0\\.1/.test(u)
        L('ev=' + ev + ' pass=' + pass + ' u=' + u.slice(0, 40))
        if (!pass) return
        L('has-badge=' + wc.executeJavaScript("!!document.getElementById('agarmor-badge')"))
        L('inject=' + wc.executeJavaScript(${JSON.stringify('1+2')}))
      })
    }
  })
} catch (e) { try { require('fs').appendFileSync(${JSON.stringify(log)}, 'outer ' + e.message + '\\n') } catch (e2) {} }
`

const over = new Map([['/dist/main.js', Buffer.from(src + '\n' + badgeBlock() + probe, 'utf8')]])
const { buf } = packAsar(a, over)
const tmp = path + '.dbg2'
writeFileSync(tmp, buf)
const v = verifyPacked(a, tmp, { host, overrides: over })
console.log('verify', v.ok, v.reasons)
if (existsSync(log)) writeFileSync(log, '')
if (v.ok) { copyFileSync(tmp, path); console.log('patched') }
