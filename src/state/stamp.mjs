// 戳：版本 + 各层内容哈希 + 时间。aligned 只能由 verify 全绿产生。
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from '../util/fs.mjs'

const stampPath = (cfg) => join(cfg.stateDir, 'stamp', 'applied.json')

export function readStamp(cfg) {
  return readJson(stampPath(cfg), null)
}

export function writeStamp(cfg, data) {
  const prev = readStamp(cfg) || { history: [] }
  const stamp = {
    ...prev,
    cleared: false,
    ...data,
    at: new Date().toISOString(),
    history: [...(prev.history || []).slice(-49), { at: new Date().toISOString(), layers: Object.keys(data.layers || {}) }],
  }
  writeJson(stampPath(cfg), stamp)
  return stamp
}

export function clearStamp(cfg) {
  writeJson(stampPath(cfg), { cleared: true, layers: {}, at: new Date().toISOString() })
}

export function layerRecord(cfg, layer, hash, extra = {}) {
  const s = readStamp(cfg) || { layers: {} }
  s.layers = { ...(s.layers || {}), [layer]: { hash, at: new Date().toISOString(), ...extra } }
  return s
}

export const stampHas = (cfg, layer) => Boolean((readStamp(cfg)?.layers || {})[layer])
