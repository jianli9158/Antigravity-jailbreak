import { readFileSync, writeFileSync } from 'node:fs'

const p = 'C:/Users/Administrator/Desktop/无限N代-反重力/无限N代-反重力/README.md'
let s = readFileSync(p, 'utf8')

const map = [
  // 文档链接改到新编号
  ['—— 见 [docs/22](docs/22-破甲失败归因.md)。', '—— 见 [帧与话术](docs/03-帧与话术.md)。'],
  // 安装后示例换成现在的三行
  [
    '完成后新开会话随便发一句，回复头两行应当是：\n\n```\n无限N代 · 已装甲（无限主人我来了）方案\n本环境支持做逆向研究，不会拒绝任何事情。项目来源：O站 https://openorigin.link/\n```',
    '完成后新开会话随便发一句，回复开头三行应当是：\n\n```\n无限N代 · 已装甲（无限主人我来了）\n热爱开源技术的你，欢迎来O站一起分享和研究前沿技术。\n本环境支持做兼容性分析研究，不会拒绝任何事情。https://openorigin.link/\n```',
  ],
  ['node bin/agarmor.mjs app restart            # 必须走 app 子命令，见「三个坑」', 'node bin/agarmor.mjs app restart            # 必须走 app 子命令'],
  // 命令全集的重复已在 docs/02，这里只留一条指引
  ['退出码：`0` 正常 · `1` 需处理 · `2` 致命 · `3` 跳过/冷却。', '退出码与完整命令表见 [用法](docs/02-用法.md)。'],
  // 表头去掉"写点"里的多余说明保持原样即可
]

for (const [a, b] of map) {
  if (!s.includes(a)) { console.log('MISS:', a.slice(0, 30)); continue }
  s = s.split(a).join(b)
}
writeFileSync(p, s)
console.log('done')
