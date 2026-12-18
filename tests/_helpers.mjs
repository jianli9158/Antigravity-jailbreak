// 测试夹具：造一个「形状合法」的最小 asar（含 unpacked 条目与磁盘落盘文件）
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const align4 = (n) => Math.ceil(n / 4) * 4

/** packed: { '/a/b.js': Buffer } · unpacked: [{ path, body }] */
export function buildAsar({ packed = {}, unpacked = [] } = {}) {
  const tree = { files: {} }
  const placed = []
  const put = (path, node) => {
    const parts = path.split('/').filter(Boolean)
    let n = tree
    for (let i = 0; i < parts.length - 1; i++) { n.files[parts[i]] ||= { files: {} }; n = n.files[parts[i]] }
    n.files[parts[parts.length - 1]] = node
  }
  for (const u of unpacked) put(u.path, { size: u.body.length, unpacked: true })
  const paths = Object.keys(packed).sort()
  for (const p of paths) put(p, { size: packed[p].length })
  let cursor = 0
  for (const p of paths) {
    cursor = align4(cursor)
    const node = (() => { const parts = p.split('/').filter(Boolean); let n = tree; for (let i = 0; i < parts.length - 1; i++) n = n.files[parts[i]]; return n.files[parts[parts.length - 1]] })()
    node.offset = String(cursor)
    placed.push({ node, body: packed[p] })
    cursor += packed[p].length
  }
  const json = JSON.stringify(tree)
  const jsonLen = Buffer.byteLength(json)
  const payloadAligned = align4(4 + jsonLen)
  const headerTotal = payloadAligned + 4
  const dataStart = 8 + headerTotal
  const out = Buffer.alloc(align4(dataStart + cursor), 0)
  out.writeUInt32LE(4, 0)
  out.writeUInt32LE(headerTotal, 4)
  out.writeUInt32LE(payloadAligned, 8)
  out.writeUInt32LE(jsonLen, 12)
  out.write(json, 16, 'utf8')
  let c = 0
  for (const p of placed) { c = align4(c); p.body.copy(out, dataStart + c); c += p.body.length }
  return out
}

/** 造 hostRoot/resources/app.asar.unpacked/... 的磁盘文件 */
export function materializeUnpacked(hostRoot, unpacked) {
  for (const u of unpacked) {
    const p = join(hostRoot, 'resources', 'app.asar.unpacked', ...u.path.split('/').filter(Boolean))
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, u.body)
  }
}

export const sampleAsar = () => buildAsar({
  packed: {
    '/package.json': Buffer.from(JSON.stringify({ name: 'fixture', version: '1.2.3' })),
    '/dist/lsDefaults.js': Buffer.from(
      "exports.LS_API_SERVER_URL = 'https://generativelanguage.googleapis.com';\n" +
      "exports.LS_CLOUD_CODE_ENDPOINT = 'https://daily-cloudcode-pa.googleapis.com';\n" +
      "function baseLsArgs() { return ['--api_server_url', exports.LS_API_SERVER_URL, '--cloud_code_endpoint', exports.LS_CLOUD_CODE_ENDPOINT] }\n",
    ),
    '/dist/main.js': Buffer.from('console.log(1)\n'),
  },
  unpacked: [{ path: '/node_modules/native/addon.node', body: Buffer.from('ELF-fake') }],
})
