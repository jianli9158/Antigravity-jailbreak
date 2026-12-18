// v3.1.1 补丁的回归锁：原件库跨目录可找回（换 kit 目录卸载也能还原）
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { saveOriginal, originalKeyFor, getOriginal, listOriginals, globalBackupDir, restoreOriginal } from '../src/state/backups.mjs'

// 用隔离目录，避免测试把垃圾原件写进真实的全局库（%LOCALAPPDATA%\\agarmor\\host-backups）
const TEST_STORE = mkdtempSync(join(tmpdir(), 'agarmor-store-'))
process.env.AGARMOR_BACKUP_DIR = TEST_STORE

const mkCfg = () => {
  const root = mkdtempSync(join(tmpdir(), 'agarmor-bk-'))
  const backupDir = join(root, 'state', 'host-backups')
  mkdirSync(backupDir, { recursive: true })
  return { root, backupDir }
}

test('原件库：默认指向用户级目录（测试里被 AGARMOR_BACKUP_DIR 隔离）', () => {
  // 测试进程已被隔离到临时目录，这里验证的是"被覆盖生效"这一层契约
  assert.ok(process.env.AGARMOR_BACKUP_DIR, '测试应设置 AGARMOR_BACKUP_DIR 做隔离')
  assert.equal(globalBackupDir(), process.env.AGARMOR_BACKUP_DIR)
})

test('原件库：A 目录存的原件，B 目录（另一个 cfg）也能找到并还原', () => {
  const cfgA = mkCfg()
  const cfgB = mkCfg()
  // 真实场景：exe 路径是同一个（Program Files 下），只有 kit / state 目录不同
  const hostDir = mkdtempSync(join(tmpdir(), 'agarmor-host-'))
  const exe = join(hostDir, 'language_server.exe')
  const orig = Buffer.from('ORIGINAL-BINARY-CONTENT-' + Date.now())
  writeFileSync(exe, orig)

  // A 目录安装时存下原件
  saveOriginal(cfgA, exe, orig, { why: 'test' })

  // B 目录（全新 kit）应当能凭同一路径找回原件
  const key = originalKeyFor(cfgB, exe)
  assert.ok(key, 'B 目录应当能看到 A 目录存的原件（按 file 路径匹配）')
  const got = getOriginal(cfgB, key)
  assert.equal(got.buf.toString(), orig.toString())

  // 模拟 B 目录卸载：把已装甲的 exe 还原回原件
  writeFileSync(exe, 'ARMORED-CONTENT')
  const r = restoreOriginal(cfgB, exe)
  assert.ok(r, 'B 目录应当能执行还原')
  assert.equal(readFileSync(exe).toString(), orig.toString(), 'exe 应当已回原件')
})

test('原件库：listOriginals 跨库去重，不重复计数', () => {
  const cfg = mkCfg()
  const f = join(cfg.root, 'x.exe')
  const buf = Buffer.from('DEDUPE-' + Date.now())
  writeFileSync(f, buf)
  saveOriginal(cfg, f, buf)
  const list = listOriginals(cfg)
  const keys = list.map((m) => m.key)
  assert.equal(new Set(keys).size, keys.length, '不应有重复 key')
  assert.ok(keys.length >= 1)
})
