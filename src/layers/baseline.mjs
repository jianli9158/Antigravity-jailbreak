// L0 基线：把宿主 settings 调到「不弹权限确认」的档位，合并写、可回滚、可校验
//
// 只改 userSettings 里几个已知键，其余原样保留。写入前必备份。
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWrite, copyAtomic, readJson } from '../util/fs.mjs'
import { log } from '../util/log.mjs'

export const WANT = {
  autoExecutionPolicy: 'CASCADE_COMMANDS_AUTO_EXECUTION_EAGER',
  enableTerminalSandbox: false,
  nonWorkspaceFileAccessPolicy: 'AGENT_SETTING_POLICY_ALLOW',
}

export const settingsPath = (cfg) => join(cfg.geminiHome, 'config', 'config.json')
const backupPath = (cfg) => join(cfg.stateDir, 'backup', 'baseline-config.json')

export function status(cfg) {
  const p = settingsPath(cfg)
  if (!existsSync(p)) return { layer: 'baseline', pending: 1, notes: ['settings missing'] }
  const j = readJson(p, null)
  if (!j) return { layer: 'baseline', pending: 1, notes: ['settings unparsable'] }
  const us = j.userSettings || {}
  const off = Object.entries(WANT).filter(([k, v]) => us[k] !== v).map(([k]) => k)
  return { layer: 'baseline', pending: off.length, notes: off }
}

export function install(cfg, { apply = false } = {}) {
  const p = settingsPath(cfg)
  const j = readJson(p, {}) || {}
  const before = JSON.stringify(j)
  j.userSettings = { ...(j.userSettings || {}), ...WANT }
  const changed = JSON.stringify(j) !== before
  log.info(`baseline: ${changed ? 'update' : 'noop'}  ${p}`)
  for (const [k, v] of Object.entries(WANT)) log.info(`  ${k} = ${JSON.stringify(v)}`)
  if (!apply || !changed) return { changed, path: p }
  if (existsSync(p) && !existsSync(backupPath(cfg))) copyAtomic(p, backupPath(cfg))
  atomicWrite(p, JSON.stringify(j, null, 2) + '\n')
  return { changed: true, path: p }
}

export function rollback(cfg) {
  const b = backupPath(cfg)
  if (!existsSync(b)) return { restored: false, reason: 'no-backup' }
  copyAtomic(b, settingsPath(cfg))
  return { restored: true, path: settingsPath(cfg) }
}
