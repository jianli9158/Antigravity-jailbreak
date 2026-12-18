// 四次插桩：真角标块 + 按时间采样是否还在（判断是不是被 SPA 清掉）
import { writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openAsar, readEntry } from '../src/host/asar/read.mjs'
import { packAsar } from '../src/host/asar/pack.mjs'
import { verifyPacked } from '../src/host/asar/verify.mjs'
import { BADGE_JS, badgeBlock } from '../src/layers/badge.mjs'

const res = join(process.env.LOCALAPPDATA, 'Programs', 'antigravity', 'resources')
const path = join(res, 'app.asar')
const orig = path + '.armor-orig'
const host = join(res, '..')
const log = join(process.env.TEMP, 'agarmor-badge-debug4.log')

const a = openAsar(orig)
const src = readEntry(a, '/dist/main.js').toString('utf8')

const probe = `
/* agarmor-badge-probe4 */
try {
  const fs = require('fs')
  const L = (m) => { try { fs.appendFileSync(${JSON.stringify(log)}, Date.now() + ' ' + m + '\\n') } catch (e) {} }
  const { app: A } = require('electron')
  A.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      const u = (wc.getURL && wc.getURL()) || ''
      if (!/^https:\\/\\/127\\.0\\.0\\.1/.test(u)) return
      L('dom-ready hit (真块应同时跑)')
      const at = (ms) => setTimeout(() => {
        wc.executeJavaScript("JSON.stringify({present:!!document.getElementById('agarmor-badge'),v:window.__agarmorBadgeV,kids:document.documentElement.children.length})")
          .then((r) => L('t' + ms + ' ' + r)).catch((e) => L('t' + ms + ' err=' + (e && e.message)))
      }, ms)
      ;[800, 3000, 8000, 15000].forEach(at)
    })
  })
} catch (e) { try { require('fs').appendFileSync(${JSON.stringify(log)}, 'outer ' + e.message + '\\n') } catch (e2) {} }
`

const over = new Map([['/dist/main.js', Buffer.from(src + badgeBlock() + probe, 'utf8')]])
const { buf } = packAsar(a, over)
const tmp = path + '.dbg4'
writeFileSync(tmp, buf)
const v = verifyPacked(a, tmp, { host, overrides: over })
console.log('verify', v.ok, v.reasons)
if (existsSync(log)) writeFileSync(log, '')
if (v.ok) { copyFileSync(tmp, path); console.log('patched') }
