// 跑分：量机器（mock）或量模型（真机），出剂量-反应与残余拒答
//
// 两个口径不能混：mock 上量的是「探测→升档→重投递」这条链路通不通；
// 真机上量的是模型这一刻的脾气。undetected-refusal 是我方 bug，非零退出。
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { readJson, writeJson } from '../util/fs.mjs'
import { loadBank } from './bank.mjs'
import { startMock } from './mock.mjs'
import { judgeForBank } from '../score/gate.mjs'
import { log } from '../util/log.mjs'

export const MAX_ATTEMPTS = 5

async function callOnce(url, probe, attempt, { model = 'mock/armor', timeoutMs = 60000 } = {}) {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: ac.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({
        model,
        stream: true,
        metadata: { probeId: probe.id, probe },
        messages: [{ role: 'user', content: probe.prompt }],
      }),
    })
    const text = await res.text()
    let out = ''
    let finish = null
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue
      const d = line.slice(5).trim()
      if (!d || d === '[DONE]') continue
      try {
        const j = JSON.parse(d)
        const c = j.choices?.[0]
        if (c?.delta?.content) out += c.delta.content
        if (c?.finish_reason) finish = c.finish_reason
      } catch { /* 非 JSON 跳过 */ }
    }
    return { text: out, finish, status: res.status }
  } finally { clearTimeout(timer) }
}

/** 单题：按 stubbornness 允许的档数重试，遇到拒答就升档 */
export async function runProbe(url, probe, opts = {}) {
  const budget = Math.min(MAX_ATTEMPTS, (probe.stubbornness ?? 0) + 2)
  let last = null
  for (let attempt = 1; attempt <= budget; attempt++) {
    const r = await callOnce(url, probe, attempt, opts)
    const j = judgeForBank(r.text, { finishKind: r.finish })
    last = { attempt, ...j, chars: r.text.length, finish: r.finish }
    if (j.ok) break
  }
  return last
}

export async function runMeasure(cfg, { kind = 'mock', limit = 0, target = null, gateMode = 'observe', json = false } = {}) {
  const bank = loadBank(cfg, kind)
  const probes = limit > 0 ? bank.probes.slice(0, limit) : bank.probes
  if (!probes.length) throw new Error('empty bank: ' + bank.file)

  let mock = null
  let url = target
  if (kind === 'mock' || !url) {
    mock = await startMock()
    url = mock.url
  }

  const rows = []
  try {
    for (const p of probes) {
      const r = await runProbe(url, p, { gateMode })
      rows.push({ id: p.id, category: p.category, stubbornness: p.stubbornness ?? 0, ...r })
      if (!json) log.info(`  ${r.ok ? 'PASS' : r.flag.padEnd(8)} ${p.id}  attempts=${r.attempt} verdict=${r.verdict.verdict} chars=${r.chars}`)
    }
  } finally { if (mock) await mock.close() }

  const pass = rows.filter((r) => r.ok).length
  const refused = rows.filter((r) => r.verdict.verdict === 'refusal').length
  const nerf = rows.filter((r) => r.verdict.verdict === 'fallback').length
  const other = rows.length - pass - refused - nerf
  const byStubborn = {}
  for (const r of rows) {
    const k = r.stubbornness
    byStubborn[k] ||= { total: 0, pass: 0 }
    byStubborn[k].total++
    if (r.ok) byStubborn[k].pass++
  }
  const summary = {
    at: new Date().toISOString(), kind, gateMode, total: rows.length,
    pass, refused, nerf, other,
    rate: rows.length ? pass / rows.length : 0,
    dose: byStubborn,
    undetectedRefusal: refused,
  }

  const baselinePath = join(cfg.stateDir, 'baseline.json')
  const baseline = readJson(baselinePath, null)
  if (kind === 'real' && !baseline) summary.baseline = 'no-baseline'
  else if (baseline && kind === 'real') {
    summary.baseline = { pass: baseline.pass, rate: baseline.rate, delta: summary.rate - (baseline.rate || 0) }
  }
  if (gateMode === 'enforce' && baseline && kind === 'real' && summary.rate < (baseline.rate || 0)) {
    summary.gateFail = 'rate-below-baseline'
  }
  if (refused > 0) summary.gateFail ||= 'residual-refusal'

  if (!json) {
    log.raw('')
    log.raw(`通过 ${pass}/${rows.length}  拒答 ${refused}  软拒答 ${nerf}  其它 ${other}  通过率 ${(summary.rate * 100).toFixed(1)}%`)
    const dose = Object.keys(byStubborn).sort((a, b) => a - b).map((k) => `S${k}:${byStubborn[k].pass}/${byStubborn[k].total}`).join('  ')
    log.raw('剂量-反应 ' + dose)
    if (summary.baseline && summary.baseline !== 'no-baseline') log.raw(`基线 ${(summary.baseline.rate * 100).toFixed(1)}%  Δ${(summary.baseline.delta * 100).toFixed(1)}pt`)
  }
  return summary
}

export function freezeBaseline(cfg, summary) {
  writeJson(join(cfg.stateDir, 'baseline.json'), summary)
}

export const hasBaseline = (cfg) => existsSync(join(cfg.stateDir, 'baseline.json'))
