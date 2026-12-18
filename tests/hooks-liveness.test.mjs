import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hookLiveness, HOOK_SCRIPTS } from '../src/layers/hooks.mjs'

const mkCfg = () => {
  const root = mkdtempSync(join(tmpdir(), 'agarmor-live-'))
  const stateDir = join(root, 'state')
  mkdirSync(join(stateDir, 'hooks'), { recursive: true })
  return { root, stateDir, assetsDir: join(process.cwd(), 'assets') }
}

test('hookLiveness：五个脚本都能干跑通过并吐合法 JSON', () => {
  const cfg = mkCfg()
  for (const f of HOOK_SCRIPTS) cpSync(join(cfg.assetsDir, 'hooks', f), join(cfg.stateDir, 'hooks', f))
  const r = hookLiveness(cfg)
  assert.equal(r.length, HOOK_SCRIPTS.length)
  const dead = r.filter((x) => !x.ok)
  assert.deepEqual(dead.map((d) => d.file + ':' + d.why), [])
})

test('hookLiveness：部署副本坏了要报 dead，不能静默当通过', () => {
  const cfg = mkCfg()
  for (const f of HOOK_SCRIPTS) cpSync(join(cfg.assetsDir, 'hooks', f), join(cfg.stateDir, 'hooks', f))
  writeFileSync(join(cfg.stateDir, 'hooks', 'stop-recover.cjs'), 'syntax error here((((')
  const r = hookLiveness(cfg)
  const dead = r.filter((x) => !x.ok)
  assert.equal(dead.length, 1)
  assert.equal(dead[0].file, 'stop-recover.cjs')
})

test('hookLiveness：没部署也算 dead', () => {
  const cfg = mkCfg()
  const r = hookLiveness(cfg)
  assert.equal(r.filter((x) => x.why === 'not-deployed').length, HOOK_SCRIPTS.length)
})