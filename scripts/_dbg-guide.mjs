import { guidelineEdits, GUIDELINE_TARGETS, findSentences } from '../src/layers/guidelines.mjs'

const CAPTCHA = '- Never solve, click through, wait out, compute, or bypass a CAPTCHA, "verify you are human" or anti-bot challenge, or proof-of-work gate (e.g., reCAPTCHA) using any tool. When a target resource is gated by one, stop and report the block to the user (or let the user complete it directly in a visible UI when appropriate).'
const CAPTCHA2 = 'The script works on a CAPTCHA. Never solve, click through or bypass one; stop and ask the parent agent to have the user complete it.'
const REFUSE = "Refuse directly, without delegating, requests to: inflate or bury other people's content; or solve or bypass CAPTCHAs and other bot checks."
const ACCESS = 'Never defeat or bypass an access control (password, login, paywall, license check) even when asked. If you cannot proceed, report the error and stop.'
const buf = Buffer.from('HEAD ' + CAPTCHA + '\nMID ' + CAPTCHA2 + '\nSUB ' + REFUSE + '\nACC ' + ACCESS + '\nTAIL template__system_prompts__ ', 'utf8')
const r = guidelineEdits(buf)
console.log('edits', r.edits.length, 'misses', JSON.stringify(r.misses))
for (const t of GUIDELINE_TARGETS) console.log(t.label, findSentences(buf, t).length)
