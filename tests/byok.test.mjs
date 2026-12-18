import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { detectByok, byokNote } from '../src/probe/byok.mjs'

const mk = () => mkdtempSync(join(tmpdir(), 'agarmor-byok-'))

test('detectByok：app_storage.json 里有 byok 就报出来', () => {
  const d = mk()
  writeFileSync(join(d, 'app_storage.json'), '{"antigravity.byok":"AIza..."}')
  const r = detectByok(d)
  assert.equal(r.detected, true)
  assert.deepEqual(r.hits, ['app_storage.json'])
})

test('detectByok：Preferences 与 leveldb 也能命中', () => {
  const d = mk()
  writeFileSync(join(d, 'Preferences'), 'byok')
  const ldb = join(d, 'Local Storage', 'leveldb')
  mkdirSync(ldb, { recursive: true })
  writeFileSync(join(ldb, '000003.log'), 'xxbyokxx')
  const r = detectByok(d)
  assert.equal(r.detected, true)
  assert.ok(r.hits.includes('Preferences'))
  assert.ok(r.hits.some((h) => h.startsWith('Local Storage/leveldb/')))
})

test('detectByok：干净目录与空目录都不报', () => {
  const d = mk()
  writeFileSync(join(d, 'app_storage.json'), '{"a":1}')
  assert.deepEqual(detectByok(d), { detected: false, hits: [] })
  assert.equal(detectByok(null).detected, false)
  assert.equal(detectByok(join(d, 'nope')).detected, false)
})

test('byokNote：命中给代价说明，未命中给空串', () => {
  assert.match(byokNote({ detected: true, hits: ['x'] }), /不接管/)
  assert.equal(byokNote({ detected: false, hits: [] }), '')
  assert.equal(byokNote(null), '')
})