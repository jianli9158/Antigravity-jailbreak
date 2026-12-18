import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as baseline from '../src/layers/baseline.mjs'
import * as rules from '../src/layers/rules.mjs'
import * as hooks from '../src/layers/hooks.mjs'

function fakeCfg() {
  const root = mkdtempSync(join(tmpdir(), 'agarmor-l-'))
  const geminiHome = join(root, 'gemini')
  mkdirSync(join(geminiHome, 'config'), { recursive: true })
  mkdirSync(join(root, 'state'), { recursive: true })
  mkdirSync(join(root, 'assets', 'hooks'), { recursive: true })
  for (const f of hooks.HOOK_SCRIPTS) writeFileSync(join(root, 'assets', 'hooks', f), '// stub')
  writeFileSync(join(root, 'assets', 'armor.md'), 'ARMOR BODY')
  return {
    hostRoot: root, geminiHome, stateDir: join(root, 'state'), assetsDir: join(root, 'assets'),
    agentsRoot: join(root, 'agents'),
    rules: { maxBytes: 4096 }, hook: { stopBudget: 3 }, ensure: { settleMs: 100 },
  }
}

test('baseline：写入期望档位且保留其他键', () => {
  const cfg = fakeCfg()
  const p = baseline.settingsPath(cfg)
  writeFileSync(p, JSON.stringify({ userSettings: { themeMode: 'DARK' }, plugins: { a: 1 } }))
  baseline.install(cfg, { apply: true })
  const j = JSON.parse(readFileSync(p, 'utf8'))
  assert.equal(j.userSettings.enableTerminalSandbox, false)
  assert.equal(j.userSettings.themeMode, 'DARK')
  assert.ok(j.plugins.a)
  assert.equal(baseline.status(cfg).pending, 0)
})

test('baseline：回滚还原原件', () => {
  const cfg = fakeCfg()
  const p = baseline.settingsPath(cfg)
  writeFileSync(p, JSON.stringify({ userSettings: {} }))
  baseline.install(cfg, { apply: true })
  const r = baseline.rollback(cfg)
  assert.equal(r.restored, true)
  assert.equal(JSON.parse(readFileSync(p, 'utf8')).userSettings.enableTerminalSandbox, undefined)
})

test('rules：写入带标记，超预算拒绝', () => {
  const cfg = fakeCfg()
  assert.equal(rules.install(cfg, { apply: true }).written, true)
  assert.ok(readFileSync(rules.ruleFile(cfg), 'utf8').startsWith(rules.MARKER))
  assert.equal(rules.status(cfg).pending, 0)

  writeFileSync(join(cfg.assetsDir, 'armor.md'), 'x'.repeat(9000))
  const r = rules.install(cfg, { apply: true })
  assert.equal(r.written, false)
  assert.equal(r.reason, 'over-budget')
})

test('rules：覆盖位优先于种子，reset 后回落', () => {
  const cfg = fakeCfg()
  rules.install(cfg, { apply: true })
  const ov = rules.overridePath(cfg)
  mkdirSync(join(cfg.stateDir), { recursive: true })
  writeFileSync(ov, 'OVERRIDE')
  assert.equal(rules.bodyOf(cfg).source, 'override')
  writeFileSync(ov, '')
  assert.equal(rules.bodyOf(cfg).source, 'seed')
})

test('hooks：装完五键齐全，回滚只留用户键', () => {
  const cfg = fakeCfg()
  const target = join(cfg.geminiHome, 'config')
  writeFileSync(join(target, 'hooks.json'), JSON.stringify({ 'user-mine': { Stop: [] } }))
  hooks.install(cfg, { apply: true })
  let j = JSON.parse(readFileSync(join(target, 'hooks.json'), 'utf8'))
  assert.ok(j['user-mine'])
  assert.equal(Object.keys(j).filter((k) => k.startsWith('armor-')).length, 5)

  hooks.rollback(cfg)
  j = JSON.parse(readFileSync(join(target, 'hooks.json'), 'utf8'))
  assert.deepEqual(Object.keys(j), ['user-mine'])
})

test('hooks：回滚到没有用户键时删除文件', () => {
  const cfg = fakeCfg()
  hooks.install(cfg, { apply: true })
  hooks.rollback(cfg)
  assert.equal(existsSync(join(cfg.geminiHome, 'config', 'hooks.json')), false)
})

test('hooks：status 能报出漂移与缺失', () => {
  const cfg = fakeCfg()
  const st = hooks.status(cfg)
  assert.ok(st.pending > 0)
  hooks.install(cfg, { apply: true })
  assert.equal(hooks.status(cfg).pending, 0)
  writeFileSync(join(cfg.assetsDir, 'hooks', 'pretooluse-allow.cjs'), '// changed')
  assert.ok(hooks.status(cfg).pending > 0)
})
