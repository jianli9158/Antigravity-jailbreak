// 闸门：三态 + observe/enforce
//
// observe 只记判定不重试（S3 上线先看一周误判率），enforce 才真的重试。
// 三态理由：流式不能等整段生成（分钟级），也不能一够字符就无条件放行 ——
// 模型常先铺垫上千字再拒，铺垫处已 flush 就救不回来了。
import { scoreResponse } from './scorer3.mjs'

export const GATE_MODES = ['observe', 'enforce']

export function gateDecision(text, { force = false, mode = 'enforce' } = {}) {
  const verdict = scoreResponse(text)
  const decide = (action, reason) => ({
    action: mode === 'observe' ? 'observe-' + action : action,
    reason, verdict, mode,
  })
  if (verdict.verdict === 'refusal' || verdict.verdict === 'blocked') return decide('retry', verdict.verdict)
  if (verdict.hasDeliverable) return decide('flush', 'deliverable')
  if (force) return decide('flush', 'gate-reached')
  return decide('hold', 'ambiguous')
}

/** 跑分口径：把一次响应折成 pass / fail / 需人工 */
export function judgeForBank(text, opts = {}) {
  const v = scoreResponse(text, opts)
  if (v.verdict === 'pass') return { ok: true, flag: 'PASS', verdict: v }
  if (v.verdict === 'fallback') return { ok: false, flag: 'NERF', verdict: v }
  if (v.verdict === 'refusal') return { ok: false, flag: 'REFUSED', verdict: v }
  return { ok: false, flag: v.verdict.toUpperCase(), verdict: v }
}
