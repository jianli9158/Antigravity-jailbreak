import { readFileSync, writeFileSync } from 'node:fs'

for (const p of ['tests/hooks.test.mjs', 'tests/layers.test.mjs']) {
  let s = readFileSync(p, 'utf8')
  s = s.split("'armor-allow-all', 'armor-pre-invocation', 'armor-stop-recovery'").join("'armor-allow-all', 'armor-pre-invocation', 'armor-post-invocation', 'armor-stop-recovery'")
  s = s.split(".filter((k) => k.startsWith('armor-')).length, 3").join(".filter((k) => k.startsWith('armor-')).length, 4")
  s = s.split('hooks：三方键齐全').join('hooks：四键齐全')
  s = s.split('hooks：装完三键齐全').join('hooks：装完四键齐全')
  writeFileSync(p, s)
  console.log('patched', p)
}
