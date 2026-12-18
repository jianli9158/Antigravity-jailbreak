import { readFileSync, writeFileSync } from 'node:fs'

function ensure(file, marker, insert, anchor) {
  const s = readFileSync(file, 'utf8')
  if (s.includes(marker)) { console.log('skip', file, marker); return }
  if (!s.includes(anchor)) { console.log('ANCHOR MISSING', file, anchor); return }
  writeFileSync(file, s.replace(anchor, insert + anchor))
  console.log('edited', file, marker)
}

// 命令注册
ensure(
  'bin/agarmor.mjs',
  "case 'scrub'",
  "      case 'scrub': return (await import('../src/cli/scrub.mjs')).run(cfg, { flags, opts, rest })\n",
  "      case 'update':",
)

// 开关注册
ensure('src/util/args.mjs', 'with-acl', "'with-acl', ", "'clean',")
