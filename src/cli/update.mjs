// update：更新器冻结 / 解冻
import { EXIT } from '../util/args.mjs'
import { log } from '../util/log.mjs'
import { status, freeze, unfreeze } from '../layers/update.mjs'

export function run(cfg, { flags, rest }) {
  const sub = rest[0] || 'status'

  if (sub === 'status') {
    const st = status(cfg)
    if (flags.json) { console.log(JSON.stringify(st, null, 2)); return st.pending ? EXIT.ACTION : EXIT.OK }
    log.raw('更新器 ' + (st.frozen === null ? '未知（yml 缺失）' : st.frozen ? '已冻结' : '未冻结') + '  出厂快照=' + (st.hasPristine ? '有' : '无'))
    for (const n of st.notes) log.raw('  - ' + n)
    return st.pending ? EXIT.ACTION : EXIT.OK
  }

  if (sub === 'freeze') {
    const r = freeze(cfg, { apply: flags.apply, withHosts: Boolean(flags['with-hosts']), withAcl: Boolean(flags['with-acl']) })
    if (!r.ok) { log.error('冻结失败: ' + r.reason); return EXIT.ACTION }
    if (!flags.apply) { log.warn('dry-run；加 --apply 执行'); return EXIT.ACTION }
    log.ok('已冻结；要升级时先跑 agarmor update unfreeze --apply')
    return EXIT.OK
  }

  if (sub === 'unfreeze') {
    const r = unfreeze(cfg, { apply: flags.apply })
    if (!r.ok) { log.error('解冻失败: ' + r.reason); return EXIT.ACTION }
    if (!flags.apply) { log.warn('dry-run；加 --apply 执行'); return EXIT.ACTION }
    log.ok('已解冻；升级完成后记得重跑 reanchor + install')
    return EXIT.OK
  }

  log.error('update <status|freeze|unfreeze>')
  return EXIT.FATAL
}
