// 五次插桩：把真块的分支逐行打日志，定位到底在哪一步退出
import { writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openAsar, readEntry } from '../src/host/asar/read.mjs'
import { packAsar } from '../src/host/asar/pack.mjs'
import { verifyPacked } from '../src/host/asar/verify.mjs'
import { BADGE_JS } from '../src/layers/badge.mjs'

const res = join(process.env.LOCALAPPDATA, 'Programs', 'antigravity', 'resources')
const path = join(res, 'app.asar')
const orig = path + '.armor-orig'
const host = join(res, '..')
const log = join(process.env.TEMP, 'agarmor-badge-debug5.log')

const a = openAsar(orig)
const src = readEntry(a, '/dist/main.js').toString('utf8')

const probe = `
/* probe5 */
try {
  const fs = require('fs')
  const L = (m) => { try { fs.appendFileSync(${JSON.stringify(log)}, Date.now() + ' ' + m + '\\n') } catch (e) {} }
  L('eval: require electron')
  const { app: A, webContents: WC } = require('electron')
  L('electron ok, WC=' + typeof WC)
  A.on('web-contents-created', (_e, wc) => {
    L('hook fired; isDestroyed=' + typeof wc.isDestroyed)
    for (const ev of ['dom-ready', 'did-finish-load', 'did-navigate', 'did-frame-finish-load']) {
      wc.on(ev, () => {
        L('ev ' + ev + ' destroyed?=' + (wc.isDestroyed && wc.isDestroyed()))
        const u = (wc.getURL && wc.getURL()) || ''
        L('  u=' + u.slice(0, 40))
        if (!/^https:\\/\\/127\\.0\\.0\\.1/.test(u)) return
        L('  pass -> execute')
        try {
          wc.executeJavaScript(${JSON.stringify(BADGE_JS)}).then((r) => L('  resolved ' + r)).catch((e) => L('  rejected ' + (e && e.message)))
        } catch (e) { L('  exec-throw ' + e.message) }
      })
    }
  })
} catch (e) { try { require('fs').appendFileSync(${JSON.stringify(log)}, 'outer ' + e.message + '\\n') } catch (e2) {} }
`

const over = new Map([['/dist/main.js', Buffer.from(src + probe, 'utf8')]])
const { buf } = packAsar(a, over)
const tmp = path + '.dbg5'
writeFileSync(tmp, buf)
const v = verifyPacked(a, tmp, { host, overrides: over })
console.log('verify', v.ok, v.reasons)
if (existsSync(log)) writeFileSync(log, '')
if (v.ok) { copyFileSync(tmp, path); console.log('patched') }
