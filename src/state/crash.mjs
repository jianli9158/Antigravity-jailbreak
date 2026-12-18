// 常驻进程不得静默死：任何未捕获异常只落盘 + 记日志，不退出
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir } from '../util/fs.mjs'
import { log } from '../util/log.mjs'

let installed = false

export function installCrashGuards(cfg, tag = 'run') {
  if (installed) return
  installed = true
  const file = () => {
    const dir = ensureDir(join(cfg.stateDir, 'logs'))
    return join(dir, tag + '-crash.log')
  }
  process.on('uncaughtException', (e) => {
    try { appendFileSync(file(), `${new Date().toISOString()} uncaught ${e?.stack || e}\n`) } catch {}
    log.error('uncaught:', e?.message || e)
  })
  process.on('unhandledRejection', (e) => {
    try { appendFileSync(file(), `${new Date().toISOString()} rejection ${e?.stack || e}\n`) } catch {}
    log.error('rejection:', e?.message || e)
  })
}
