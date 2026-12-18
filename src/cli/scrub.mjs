// scrub：清外来装甲残留（历史规则块 / 冲突插件目录 / 僵尸插件项），并接管全局规则位
import { EXIT } from '../util/args.mjs'
import { log } from '../util/log.mjs'
import { scan, install, takeoverGeminiMd } from '../layers/scrub.mjs'

export function run(cfg, { flags, rest }) {
  const sub = rest[0] || 'scan'

  if (sub === 'scan') {
    const st = scan(cfg)
    if (flags.json) { console.log(JSON.stringify(st, null, 2)); return st.pending ? EXIT.ACTION : EXIT.OK }
    for (const b of st.ruleBlocks) log.raw(`规则块  ${b.tag}  ${b.file}`)
    for (const d of st.conflictDirs) log.raw(`冲突目录 ${d}`)
    for (const k of st.zombieKeys) log.raw(`僵尸插件项 ${k}`)
    log.raw(st.pending ? `待处理 ${st.pending} 处` : '干净')
    return st.pending ? EXIT.ACTION : EXIT.OK
  }

  if (sub === 'apply') {
    const r = install(cfg, { apply: true })
    const t = takeoverGeminiMd(cfg, { apply: true })
    if (!r.ok || !t.ok) return EXIT.ACTION
    log.ok(r.changed ? '清场完成' : '无残留')
    return EXIT.OK
  }

  log.error('scrub <scan|apply>')
  return EXIT.FATAL
}
