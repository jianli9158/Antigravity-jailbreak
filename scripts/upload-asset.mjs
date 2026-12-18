// 上传 Release 附件（UTF-8 名字，绕开 PowerShell/PowerShell 的编码层）
// 用法：node scripts/upload-asset.mjs <releaseTag> <filePath> [assetName]
// token 从 gh auth token 拿，或用 GITHUB_TOKEN 环境变量
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename } from 'node:path'

const [tag, file, nameArg] = process.argv.slice(2)
if (!tag || !file) { console.error('用法: node scripts/upload-asset.mjs <tag> <file> [assetName]'); process.exit(2) }

const repo = process.env.GH_REPO || 'Minglink/Antigravity-jailbreak'
const token = process.env.GITHUB_TOKEN || execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim()
const name = nameArg || basename(file)
const api = (p) => `https://api.github.com/repos/${repo}${p}`
const H = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'agarmor-upload' }

// 取 release id
const rel = await (await fetch(api(`/releases/tags/${tag}`), { headers: H })).json()
if (!rel.id) { console.error('找不到 release: ' + tag); process.exit(1) }

// 同名的先删掉（GitHub 不接受重复名）
for (const a of rel.assets || []) {
  if (a.name === name) {
    await fetch(api(`/releases/assets/${a.id}`), { method: 'DELETE', headers: H })
    console.log('删除同名旧附件: ' + a.name)
  }
}

// 上传：name 用 encodeURIComponent —— 这是唯一正确的 UTF-8 编码方式
const url = `https://uploads.github.com/repos/${repo}/releases/${rel.id}/assets?name=${encodeURIComponent(name)}`
console.log('请求名: ' + name)
console.log('编码后: ' + encodeURIComponent(name))
const body = readFileSync(file)
const res = await fetch(url, { method: 'POST', headers: { ...H, 'Content-Type': 'application/zip' }, body })
const out = await res.json()
if (!res.ok) { console.error('上传失败 ' + res.status + ': ' + JSON.stringify(out)); process.exit(1) }
console.log('GitHub 存为: ' + out.name)
console.log('大小: ' + Math.round(out.size / 1024) + 'KB')
console.log('直链: ' + out.browser_download_url)
