// S2-S5 的占位：先明确说"还没做"，不假装
import { EXIT } from '../util/args.mjs'
import { log } from '../util/log.mjs'

const PLAN = {
  install: 'S2/S3/S4 —— 分层安装（dry-run 默认）',
  ensure: 'S4 —— 幂等自愈',
  rollback: 'S4 —— 分层还原',
  uninstall: 'S5 —— 全量逆放',
  reanchor: 'S4 —— 重锚流水线',
  divert: 'S3 —— 本地改道',
  rules: 'S2 —— 规则注入位',
  armor: 'S2 —— 装甲正文覆盖位',
}

export function run(cfg, cmd, { flags }) {
  const stage = PLAN[cmd] || '未知'
  log.warn(`${cmd}: 尚未实现（${stage}）`)
  log.info('已就绪: status / verify / doctor / host probe / probe bank|measure|alive / selftest')
  return flags.json ? console.log(JSON.stringify({ cmd, implemented: false, stage })) : EXIT.ACTION
}
