// BYOK 侦测（只读、软信号）
//
// 2.38.0 起宿主自带 BYOK（Settings > Models > API Keys），本地对话与 commit message
// 直接走公开 Gemini Developer API，**不经过 cloud_code_endpoint** —— 也就是说开了 BYOK，
// asar 改道 / 出站整形 / exe 判官补丁全都不在这条链路上。而且它零自动回退：
// key 一限额就整体失败，用户很容易归因为"装了装甲才不稳"。
//
// 这里只做"看见就说"，不判红：开 BYOK 是正当选择，只是要知道代价。
// 探不到不等于没开（key 存在操作系统凭据库里时，本地文件里可能一个字都没有）。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const NEEDLE = 'byok'
const MAX_FILE = 4 * 1024 * 1024

function hasToken(file) {
  try {
    if (!existsSync(file) || statSync(file).size > MAX_FILE) return false
    return readFileSync(file).includes(Buffer.from(NEEDLE))
  } catch { return false }
}

/** 返回 { detected, hits: [文件…] }；未命中就是未命中，不猜 */
export function detectByok(userDataDir) {
  const hits = []
  if (!userDataDir) return { detected: false, hits }
  const plain = ['app_storage.json', 'Preferences', 'Local State']
  for (const f of plain) if (hasToken(join(userDataDir, f))) hits.push(f)
  const ldb = join(userDataDir, 'Local Storage', 'leveldb')
  try {
    for (const n of readdirSync(ldb)) {
      if (!/\.(log|ldb)$/.test(n)) continue
      if (hasToken(join(ldb, n))) hits.push('Local Storage/leveldb/' + n)
    }
  } catch { /* 没有这个目录就算了 */ }
  return { detected: hits.length > 0, hits }
}

export function byokNote(r) {
  if (!r?.detected) return ''
  return 'BYOK 已启用：本地对话走公开 Gemini Developer API，不经过本机改道（L3/L4/L5 不接管）；只想用套餐就删掉 key'
}
