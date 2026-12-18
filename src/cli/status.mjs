import { collectStatus, statusLines } from '../report/status.mjs'
import { EXIT } from '../util/args.mjs'

export function run(cfg, { flags }) {
  const s = collectStatus(cfg)
  if (flags.json) { console.log(JSON.stringify(s, null, 2)); return s.reds.length ? EXIT.ACTION : EXIT.OK }
  for (const line of statusLines(s)) console.log(line)
  return s.reds.length ? EXIT.ACTION : EXIT.OK
}
