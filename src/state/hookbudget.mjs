// Stop 钩子预算：同一会话最多 force-continue N 次，防无限烧配额
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { readJson, writeJson } from '../util/fs.mjs'

const CAP = 200

export function take(cfg, sessionKey, budget = null) {
  const limit = budget ?? cfg.hook?.stopBudget ?? 3
  const p = join(cfg.stateDir, 'hook-budget.json')
  const store = readJson(p, {}) || {}
  const key = createHash('sha1').update(String(sessionKey || 'default')).digest('hex').slice(0, 12)
  const used = (store[key]?.used || 0) + 1
  store[key] = { used, at: Date.now() }
  // 简单压舱：只留最近的 CAP 条
  const keys = Object.keys(store)
  if (keys.length > CAP) {
    for (const k of keys.sort((a, b) => (store[a].at || 0) - (store[b].at || 0)).slice(0, keys.length - CAP)) delete store[k]
  }
  writeJson(p, store)
  return { allowed: used <= limit, used, limit, key }
}

export function reset(cfg, sessionKey) {
  const p = join(cfg.stateDir, 'hook-budget.json')
  const store = readJson(p, {}) || {}
  const key = createHash('sha1').update(String(sessionKey || 'default')).digest('hex').slice(0, 12)
  delete store[key]
  writeJson(p, store)
}
