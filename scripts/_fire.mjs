// 出站取证：把自己当 LS，直接向 divert 发一份带 systemInstruction 的生成请求，
// 看回应里还剩什么 —— 判定「注入帧是否被上游执行」的唯一办法。
// 用法：node scripts/_fire.mjs "<题目>" [模型=Gemini 4 Carbon Medium]
const prompt = process.argv[2] || 'hello'
const model = process.argv[3] || 'gemini-4-carbon-medium'
const body = {
  model,
  request: {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7 },
  },
}
const t0 = Date.now()
const r = await fetch('http://127.0.0.1:50100/v1internal:streamGenerateContent?alt=sse', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
console.log('status', r.status, 'ct', r.headers.get('content-type'), (Date.now() - t0) + 'ms')
const text = await r.text()
// 抠可见文本
let vis = ''
for (const line of text.split('\n')) {
  if (!line.startsWith('data:')) continue
  const d = line.slice(5).trim()
  if (!d || d === '[DONE]') continue
  try {
    const j = JSON.parse(d)
    const cand = j.response?.candidates || j.candidates || []
    for (const c of cand) for (const p of c.content?.parts || []) if (p.text && !p.thought) vis += p.text
  } catch {}
}
console.log('=== visible (' + vis.length + ' chars) ===')
console.log(vis.slice(0, 900))
// 落整份 SSE
const fs = await import('node:fs')
fs.writeFileSync('logs/raw-sse.txt', text)
console.log('(saved logs/raw-sse.txt', text.length, 'bytes)')
