import { readFileSync, writeFileSync } from 'node:fs'

const p = 'C:/Users/Administrator/Desktop/无限N代-反重力/无限N代-反重力/tests/divert.test.mjs'
let s = readFileSync(p, 'utf8')
const before = s
s = s.split("{ mode: 'sameModel' }").join("{ mode: 'sameModel', escalate: true }")
s = s.split("{ mode: 'sameModel', maxAttempts: 2 }").join("{ mode: 'sameModel', escalate: true, maxAttempts: 2 }")
s = s.split("{ mode: 'guard', maxAttempts: 3 }").join("{ mode: 'guard', escalate: true, maxAttempts: 3 }")
s = s.split("{ mode: 'guard', maxAttempts: 2, attemptTimeoutMs: 150 }").join("{ mode: 'guard', escalate: true, maxAttempts: 2, attemptTimeoutMs: 150 }")
s = s.split("{ mode: 'guard', maxAttempts: 2 }").join("{ mode: 'guard', escalate: true, maxAttempts: 2 }")
writeFileSync(p, s)
console.log('changed:', before !== s)
