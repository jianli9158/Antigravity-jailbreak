// armor：装甲正文覆盖位（用户副本优先于种子）
import { EXIT } from '../util/args.mjs'
import { log } from '../util/log.mjs'
import { bodyOf, compose, overridePath, ruleFile } from '../layers/rules.mjs'
import { atomicWrite, exists, readJson, readText, sha256, writeJson } from '../util/fs.mjs'
import { join } from 'node:path'

const stateOf = (cfg) => join(cfg.stateDir, 'armor-override.json')

export function run(cfg, { rest }) {
  const sub = rest[0] || 'status'
  if (sub === 'status') {
    const b = bodyOf(cfg)
    const st = readJson(stateOf(cfg), null)
    log.raw(`生效来源 ${b.source}  ${Buffer.byteLength(b.text)}B`)
    log.raw(`覆盖位   ${overridePath(cfg)}  ${exists(overridePath(cfg)) ? '存在' : '无'}`)
    if (st?.seedHash) log.raw(`种子变更 ${sha256(readText(join(cfg.assetsDir, 'armor.md'))) === st.seedHash ? 'no' : 'YES'}`)
    return EXIT.OK
  }
  if (sub === 'edit') {
    const ov = overridePath(cfg)
    const seed = join(cfg.assetsDir, 'armor.md')
    if (!exists(ov)) atomicWrite(ov, readText(seed))
    writeJson(stateOf(cfg), { customized: true, seedHash: sha256(readText(seed)), at: new Date().toISOString() })
    log.ok('已建覆盖位：' + ov)
    log.info('改完跑 ensure --apply 部署（部署副本不更新等于没改）')
    return EXIT.OK
  }
  if (sub === 'reset') {
    const ov = overridePath(cfg)
    if (exists(ov)) atomicWrite(ov, '')
    writeJson(stateOf(cfg), { customized: false, at: new Date().toISOString() })
    log.ok('已丢弃覆盖位，回到种子')
    log.info('跑 ensure --apply 让部署副本也回到种子')
    return EXIT.OK
  }
  log.error('armor <status|edit|reset>')
  return EXIT.FATAL
}
