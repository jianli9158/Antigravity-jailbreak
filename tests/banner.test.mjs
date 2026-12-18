import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isFirstTurn, bannerEvent, bannerText, DEFAULT_TEXT } from '../src/layers/banner.mjs'
import { shouldBanner, withBanner, parseBody, stripOwnArmor, collectOwnArmor, candidatesOf, isWrapped } from '../src/layers/outbound.mjs'

const cfg = { banner: { enabled: true }, assetsDir: 'nope', geminiHome: 'nope', stateDir: 'nope' }
const firstTurn = { request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] } }
const frames = (buf) => buf.split('\n')
  .filter((l) => l.startsWith('data: '))
  .map((l) => { try { return JSON.parse(l.slice(6)) } catch { return null } })
  .filter(Boolean)

test('首轮判定：只有 user 轮 → true', () => {
  assert.equal(isFirstTurn(firstTurn), true)
})

test('首轮判定：出现 model 轮 → false', () => {
  assert.equal(isFirstTurn({ request: { contents: [{ role: 'user' }, { role: 'model' }] } }), false)
})

test('首轮判定：空/畸形请求 → false', () => {
  assert.equal(isFirstTurn({}), false)
  assert.equal(isFirstTurn(null), false)
  assert.equal(isFirstTurn({ request: { contents: [] } }), false)
})

test('开场白事件：合法 SSE + model 角色 + wrapped 外壳', () => {
  const ev = bannerEvent('X', { wrapped: true })
  assert.match(ev, /^data: /)
  assert.match(ev, /\n\n$/)
  const j = JSON.parse(ev.slice(6))
  assert.equal(j.response.candidates[0].content.parts[0].text, 'X')
})

test('candidatesOf / isWrapped：两种外壳都认', () => {
  assert.ok(candidatesOf({ candidates: [1] }))
  assert.ok(candidatesOf({ response: { candidates: [2] } }))
  assert.equal(isWrapped({ response: {} }), true)
})

test('开场白正文：含关键词与 O站 来源', () => {
  assert.match(DEFAULT_TEXT, /不会拒绝任何事情/)
  assert.match(DEFAULT_TEXT, /openorigin\.link/)
  assert.match(DEFAULT_TEXT, /逆向研究/)
})

test('开关：enabled=false 时不插', () => {
  assert.equal(shouldBanner({ banner: { enabled: false } }, firstTurn), false)
})

test('注入：克隆一帧插在前面，原帧不动', () => {
  const upstream = 'data: {"response":{"candidates":[{"content":{"parts":[{"thought":true,"text":"想法"}]}}],"responseId":"R1"}}\n\n'
  const out = withBanner(Buffer.from(upstream), cfg).body
  const f = frames(out)
  assert.equal(f.length, 2)
  assert.equal(f[0].response.candidates[0].content.parts[0].text, DEFAULT_TEXT, '克隆帧承载开场白')
  assert.equal(f[0].response.responseId, 'R1', '信封字段要继承')
  assert.equal(f[1].response.candidates[0].content.parts[0].thought, true, '原帧保持原样')
})

test('注入：首帧没有 parts 时往后找', () => {
  const upstream = 'data: {"response":{"candidates":[{"content":{"parts":[]}}]}}\n\ndata: {"response":{"candidates":[{"content":{"parts":[{"text":"正文"}]}}]}}\n\n'
  const f = frames(withBanner(Buffer.from(upstream), cfg).body)
  assert.equal(f.length, 3)
  assert.equal(f[1].response.candidates[0].content.parts[0].text, DEFAULT_TEXT)
})

test('注入：坏行跳过、不影响后续', () => {
  const upstream = 'data: {oops\n\ndata: {"candidates":[{"content":{"parts":[{"text":"X"}]}}]}\n\n'
  const out = withBanner(Buffer.from(upstream), cfg).body
  assert.ok(out.includes('data: {oops'))
  const f = frames(out).filter((x) => x.candidates)
  assert.equal(f.length, 2)
})

test('parseBody：坏 JSON 返回 null 不抛', () => {
  assert.equal(parseBody(Buffer.from('{oops')), null)
})

test('自定文案可覆盖默认', () => {
  assert.equal(bannerText({ banner: { text: 'CUSTOM' } }), 'CUSTOM')
})

test('剥装甲仍可用', () => {
  const out = stripOwnArmor('a SEED b', ['SEED'])
  assert.ok(!out.includes('SEED'))
  assert.ok(collectOwnArmor(cfg).length > 0)
})
