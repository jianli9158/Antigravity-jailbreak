import { readFileSync, writeFileSync } from 'node:fs'

const p = 'package.json'
const j = JSON.parse(readFileSync(p, 'utf8'))
j.scripts.test = 'node --test --test-concurrency=1 --test-force-exit "tests/*.test.mjs"'
writeFileSync(p, JSON.stringify(j, null, 2) + '\n')
console.log('test script:', j.scripts.test)
