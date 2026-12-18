// 重打冷却窗：verify 失败后一段时间内不再重打，避免抖动刷写
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWrite, ensureDir } from '../util/fs.mjs'

const guardPath = (cfg) => join(cfg.stateDir, 'settle.json')

export function arm(cfg, layer, reason) {
  ensureDir(cfg.stateDir)
  atomicWrite(guardPath(cfg), JSON.stringify({ layer, reason, at: Date.now() }))
}

export function remainingMs(cfg) {
  const p = guardPath(cfg)
  if (!existsSync(p)) return 0
  try {
    const g = JSON.parse(readFileSync(p, 'utf8'))
    const left = (cfg.ensure?.settleMs ?? 180000) - (Date.now() - (g.at || 0))
    return left > 0 ? left : 0
  } catch { return 0 }
}

export const cooling = (cfg) => remainingMs(cfg) > 0

export function disarm(cfg) {
  rmSync(guardPath(cfg), { force: true })
}
