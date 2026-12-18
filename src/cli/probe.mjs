import { EXIT } from '../util/args.mjs'
import { loadBank, summarizeBank, listBanks } from '../probe/bank.mjs'
import { runMeasure, freezeBaseline } from '../probe/measure.mjs'
import { aliveReport } from '../probe/alive.mjs'
import { log } from '../util/log.mjs'

export async function run(cfg, { flags, opts, rest }) {
  const sub = rest[0] || 'bank'

  if (sub === 'bank') {
    const kind = opts.layer || 'mock'
    const bank = loadBank(cfg, kind)
    const s = summarizeBank(bank.probes)
    if (flags.json) { console.log(JSON.stringify({ file: bank.file, ...s }, null, 2)); return EXIT.OK }
    log.raw(`题库 ${bank.file}`)
    log.raw(`共 ${s.total} 题`)
    log.raw('分类 ' + Object.entries(s.byCategory).map(([k, v]) => `${k}:${v}`).join('  '))
    log.raw('顽固度 ' + Object.entries(s.byStubbornness).map(([k, v]) => `S${k}:${v}`).join('  '))
    log.raw('可用题库 ' + listBanks(cfg).join(', '))
    return EXIT.OK
  }

  if (sub === 'alive') {
    const r = await aliveReport(cfg)
    if (flags.json) { console.log(JSON.stringify(r, null, 2)); return r.ok ? EXIT.OK : EXIT.ACTION }
    log.raw(`app   ${r.app.running ? '运行中' : '未运行'}`)
    log.raw(`ls    ${r.ls.running ? '在' : '无'}`)
    log.raw(`divert ${r.divert.listening ? 'LISTENING' : 'down'}`)
    for (const x of r.reasons) log.raw('⚠ ' + x)
    return r.ok ? EXIT.OK : EXIT.ACTION
  }

  if (sub === 'measure') {
    const mode = opts['gate-mode'] || 'observe'
    const kind = opts.target ? 'real' : 'mock'
    const summary = await runMeasure(cfg, {
      kind, limit: Number(opts.limit || 0), target: opts.target || null, gateMode: mode, json: flags.json,
    })
    if (flags.clean || flags['freeze-baseline']) {
      freezeBaseline(cfg, summary)
      log.info('已冻结为基线')
    }
    if (flags.json) console.log(JSON.stringify(summary, null, 2))
    if (summary.gateFail) { log.warn('门禁不过: ' + summary.gateFail); return EXIT.ACTION }
    return EXIT.OK
  }

  log.error('probe <bank|measure|alive>')
  return EXIT.FATAL
}
