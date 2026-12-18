// 三次插桩：把 executeJavaScript 的 resolve/reject 落日志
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
const log = join(process.env.TEMP, 'agarmor-badge-debug3.log')

const a = openAsar(orig)
const src = readEntry(a, '/dist/main.js').toString('utf8')

const probe = `
/* agarmor-badge-probe3 */
try {
  const fs = require('fs')
  const L = (m) => { try { fs.appendFileSync(${JSON.stringify(log)}, Date.now() + ' ' + m + '\\n') } catch (e) {} }
  const { app: A } = require('electron')
  A.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      const u = (wc.getURL && wc.getURL()) || ''
      if (!/^https:\\/\\/127\\.0\\.0\\.1/.test(u)) return
      L('dom-ready hit')
      wc.executeJavaScript(${JSON.stringify(BADGE_JS)})
        .then((r) => L('resolved: ' + String(r)))
        .catch((e) => L('rejected: ' + (e && e.message)))
      setTimeout(() => {
        wc.executeJavaScript("!!document.getElementById('agarmor-badge')")
          .then((r) => L('after-800ms present=' + r))
          .catch((e) => L('after-800ms err=' + (e && e.message)))
      }, 800)
      setTimeout(() => {
        wc.executeJavaScript("JSON.stringify({v:window.__agarmorBadgeV, conn:!!(document.getElementById('agarmor-badge')||{}).isConnected})")
          .then((r) => L('after-3000ms ' + r))
          .catch((e) => L('after-3000ms err=' + (e && e.message)))
      }, 3000)
    })
  })
} catch (e) { try { require('fs').appendFileSync(${JSON.stringify(log)}, 'outer ' + e.message + '\\n') } catch (e2) {} }
`

const over = new Map([['/dist/main.js', Buffer.from(src + probe, 'utf8')]])
const { buf } = packAsar(a, over)
const tmp = path + '.dbg3'
writeFileSync(tmp, buf)
const v = verifyPacked(a, tmp, { host, overrides: over })
console.log('verify', v.ok, v.reasons)
if (existsSync(log)) writeFileSync(log, '')
if (v.ok) { copyFileSync(tmp, path); console.log('patched') }
