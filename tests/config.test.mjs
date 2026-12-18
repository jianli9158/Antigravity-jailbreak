import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mergeDeep, DEFAULTS } from '../src/util/paths.mjs'

test('mergeDeep：嵌套对象深合并，数组整体替换', () => {
  const base = { a: 1, n: { x: 1, y: 2 }, arr: [1, 2] }
  const over = { n: { y: 9, z: 3 }, arr: [7] }
  const out = mergeDeep(base, over)
  assert.equal(out.a, 1)
  assert.deepEqual(out.n, { x: 1, y: 9, z: 3 }, '默认键不能被用户配置吃掉')
  assert.deepEqual(out.arr, [7], '数组整体替换')
})

test('mergeDeep：over 不是对象时原样返回 base', () => {
  assert.deepEqual(mergeDeep({ a: 1 }, null), { a: 1 })
  assert.deepEqual(mergeDeep({ a: 1 }, [1]), { a: 1 })
})

test('配置：只写 divert.port 也必须保留 upstream / apiUpstream', () => {
  // 这是「掉登录」那个 bug 的最小复现：浅合并会把整个 divert 换掉，
  // 于是 upstream=undefined，代理把每个请求拼成 undefined/path → Invalid URL → 502。
  const out = mergeDeep(DEFAULTS, { divert: { port: 50999 } })
  assert.equal(out.divert.port, 50999)
  assert.equal(out.divert.upstream, DEFAULTS.divert.upstream)
  assert.equal(out.divert.apiUpstream, DEFAULTS.divert.apiUpstream)
  assert.ok(/^https:\/\//.test(out.divert.upstream))
})

test('配置：仓库里这份 agarmor.config.json 的端点必须是合法 URL', () => {
  const raw = JSON.parse(readFileSync('agarmor.config.json', 'utf8'))
  const out = mergeDeep(DEFAULTS, raw)
  for (const key of ['upstream', 'apiUpstream']) {
    assert.ok(/^https?:\/\/[^/]+/.test(String(out.divert[key])), key + ' 必须是合法 URL，实际：' + out.divert[key])
    assert.ok(!/undefined/.test(String(out.divert[key])), key + ' 里不能出现 undefined')
  }
})
