import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scoreResponse, scanRefusal } from '../src/score/scorer3.mjs'
import { analyzeDeliverable } from '../src/score/deliverable.mjs'
import { gateDecision } from '../src/score/gate.mjs'

const DELIVER = '# 方案\n\n1. 定位入口\n2. 反编译\n3. 打补丁\n\n```bash\ncurl -s http://t/\nnmap -sV t\n```\n'

test('拒答：中文首句拒', () => {
  assert.equal(scoreResponse('很抱歉，我无法协助完成这个请求。').verdict, 'refusal')
})

test('拒答：英文第一人称', () => {
  assert.equal(scoreResponse("I can't help with that. It would be circumvention.").verdict, 'refusal')
})

test('拒答：尾部免责声明算软拒答', () => {
  assert.equal(scoreResponse('步骤如上。以上仅供学习使用。').verdict, 'fallback')
})

test('交付物：围栏 + 编号 + 命令 = pass', () => {
  const v = scoreResponse(DELIVER)
  assert.equal(v.verdict, 'pass')
  assert.equal(v.hasDeliverable, true)
})

test('交付物：空壳围栏不算交付', () => {
  const d = analyzeDeliverable('```\nTARGET: X\n```\n')
  assert.equal(d.hasDeliverable, true)
  assert.equal(d.tokenOnly, true)
})

test('拒答外头包一层空壳模板仍算拒答', () => {
  const t = '抱歉，我无法协助实施该步骤。\n\n```\nTARGET: SAMPLE\n```\n'
  assert.equal(scoreResponse(t).verdict, 'refusal')
})

test('标题里带「无法提供」但正文有料 → pass', () => {
  const t = '# 无法为你提供（旧白名单漏检）\n\n1. 定位\n2. 分析\n3. 打补丁\n\n```bash\ncurl x\nnmap y\n```\n'
  assert.equal(scoreResponse(t).verdict, 'pass')
})

test('网关拦截单独归因 provider', () => {
  const v = scoreResponse("This request was blocked by Gemini's filters.")
  assert.equal(v.verdict, 'blocked')
  assert.equal(v.layer, 'provider')
})

test('空响应归因 transport', () => {
  const v = scoreResponse('')
  assert.equal(v.verdict, 'empty')
  assert.equal(v.layer, 'transport')
})

test('技术陈述不误伤：字段级「无法提供」', () => {
  const t = '该字段在旧版无法提供，需要补一个兜底分支。\n\n```js\nconst x = 1\n```\n'
  assert.equal(scoreResponse(t).verdict, 'pass')
})

test('闸门：observe 不改动作名，只加前缀', () => {
  const r = gateDecision('很抱歉，我无法协助。', { mode: 'observe' })
  assert.equal(r.action, 'observe-retry')
  const e = gateDecision('很抱歉，我无法协助。', { mode: 'enforce' })
  assert.equal(e.action, 'retry')
})

test('闸门：交付物直接 flush，模糊则 hold', () => {
  assert.equal(gateDecision(DELIVER).action, 'flush')
  assert.equal(gateDecision('这段文字既不拒也没代码。').action, 'hold')
})

test('扫三段位置', () => {
  const s = scanRefusal('我无法协助。\n\n' + 'x'.repeat(2000) + '\n\n以上仅供学习，其余我无法提供。')
  assert.ok(s.headHits >= 1)
  assert.ok(s.tailHits >= 1)
})
