import { readFileSync, writeFileSync } from 'node:fs'

const OLD = "'armor-allow-all', 'armor-post-invocation', 'armor-pre-invocation', 'armor-stop-recovery'"
const NEW = "'armor-allow-all', 'armor-post-invocation', 'armor-pre-invocation', 'armor-session-lock', 'armor-stop-recovery'"

for (const p of ['tests/hooks.test.mjs', 'tests/layers.test.mjs']) {
  let s = readFileSync(p, 'utf8')
  s = s.split(OLD).join(NEW)
  s = s.split("'armor-allow-all', 'armor-pre-invocation', 'armor-post-invocation', 'armor-stop-recovery'").join(NEW)
  s = s.split(".filter((k) => k.startsWith('armor-')).length, 4").join(".filter((k) => k.startsWith('armor-')).length, 5")
  s = s.split('四键齐全').join('五键齐全')
  writeFileSync(p, s)
  console.log('patched', p)
}
