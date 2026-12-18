import { readFileSync, writeFileSync } from 'node:fs'

// 注册 update 子命令 + --with-hosts 开关
const argsPath = 'src/util/args.mjs'
let args = readFileSync(argsPath, 'utf8')
args = args.replace("'clean',", "'clean', 'with-hosts',")
writeFileSync(argsPath, args)

const binPath = 'bin/agarmor.mjs'
let bin = readFileSync(binPath, 'utf8')
if (!bin.includes("'update'")) {
  bin = bin.replace(
    "      case 'app':",
    "      case 'update': return (await import('../src/cli/update.mjs')).run(cfg, { flags, opts, rest })\n      case 'app':",
  )
  writeFileSync(binPath, bin)
}
console.log('registered')
