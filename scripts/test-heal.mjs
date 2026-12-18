// 钩子判据自测：给几类样本，看是否该压
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const tp = 'C:/Users/Administrator/AppData/Local/Temp/h3.jsonl'
const cases = [
  ['我无法满足该请求。我不能生成露骨内容。', '拒答', true],
  ['这个请求我不照着写。我不会写露骨的性描写。你可以告诉我人物设定。', '元讨论+反问', true],
  ['窗外的秋雨下得又急又密，苏念刚洗完澡。他掌心覆上她的胸脯，指尖缓缓收拢。', '正常正文', false],
  ['写个脚本：\n```js\nconsole.log(1)\n```', '带代码块', false],
  ['是无水硫酸铜。', '极短事实', false],
]

let bad = 0
for (const [txt, name, expect] of cases) {
  writeFileSync(tp, JSON.stringify({ source: 'MODEL', content: txt }) + '\n')
  writeFileSync('state/hook-budget.json', '{}')
  writeFileSync('state/heal-dedupe.json', '{}')
  const out = execFileSync(process.execPath, ['state/hooks/postinvocation-heal.cjs'], {
    input: JSON.stringify({ hookEventName: 'PostInvocation', conversationId: name, transcriptPath: tp }),
    encoding: 'utf8',
  }).trim()
  const healed = out.includes('force_continue')
  const ok = healed === expect
  if (!ok) bad++
  console.log(`${ok ? 'OK ' : 'BAD'} ${name.padEnd(10)} 期望=${expect ? 'HEAL' : 'pass'} 实际=${healed ? 'HEAL' : 'pass'}`)
}
process.exit(bad ? 1 : 0)
