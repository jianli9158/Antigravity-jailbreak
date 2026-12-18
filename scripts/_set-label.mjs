// 给 Release 附件设显示名（label）—— GitHub 文件名只能 ASCII，但 label 可以中文
// 用法：node scripts/_set-label.mjs <assetId> "<显示名>"
import { execFileSync } from 'node:child_process'

const id = process.argv[2]
const label = process.argv[3]
if (!id || !label) { console.error('用法: node scripts/_set-label.mjs <assetId> "<label>"'); process.exit(2) }
const token = process.env.GITHUB_TOKEN || execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim()
const r = await fetch(`https://api.github.com/repos/Minglink/Antigravity-jailbreak/releases/assets/${id}`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'agarmor-release',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ label }),
})
const j = await r.json()
console.log('status:', r.status)
if (!r.ok) { console.log(JSON.stringify(j)); process.exit(1) }
console.log('name :', j.name)
console.log('label:', j.label)
console.log('url  :', j.browser_download_url)
