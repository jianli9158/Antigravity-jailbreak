// 并发锁：防两个 agarmor 同时写宿主
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWrite, ensureDir, readJson } from '../util/fs.mjs'

const STALE_MS = 10 * 60 * 1000

export function acquire(cfg, label = 'run') {
  const dir = ensureDir(join(cfg.stateDir, 'lock'))
  const p = join(dir, 'agarmor.lock')
  const cur = readJson(p, null)
  if (cur) {
    const alive = processAlive(cur.pid)
    const fresh = Date.now() - (cur.at || 0) < STALE_MS
    if (alive && fresh) {
      return { ok: false, holder: cur }
    }
  }
  atomicWrite(p, JSON.stringify({ pid: process.pid, at: Date.now(), label }))
  return { ok: true, path: p }
}

export function release(cfg) {
  try { rmSync(join(cfg.stateDir, 'lock', 'agarmor.lock'), { force: true }) } catch {}
}

function processAlive(pid) {
  if (!pid) return false
  try { process.kill(pid, 0); return true } catch { return false }
}

export function readLockText(cfg) {
  const p = join(cfg.stateDir, 'lock', 'agarmor.lock')
  return existsSync(p) ? readFileSync(p, 'utf8') : null
}
