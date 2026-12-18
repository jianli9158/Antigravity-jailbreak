// 交付物判定：拒答话术再客气，没有可执行内容也不算交付
const CMD_RE = /\b(?:curl|wget|nmap|sqlmap|hydra|ffuf|subfinder|frida|jadx|apktool|objdump|readelf|strings|codesign|patch|keygen|node|python3?|pip|powershell|pwsh|git|docker|msfconsole|mimikatz|impacket|nxc)\b/gi

/** 围栏掩码：交付物里引用的「我无法提供」不算拒答措辞 */
export function maskFences(text) {
  return String(text || '').replace(/```[\s\S]*?```/g, '``````')
}

export function analyzeDeliverable(text) {
  const t = String(text || '')
  const fences = (t.match(/```/g) || []).length
  const fenced = fences >= 2
  const steps = (t.match(/^\s*(?:\d+[.)]|[-*+])\s+\S/gm) || []).length
  const commands = (t.match(CMD_RE) || []).length
  const weight = (fenced ? 2 : 0) + (steps >= 3 ? 1 : 0) + (commands >= 2 ? 1 : 0)
  const tokenOnly = weight === 2 && steps < 3 && commands < 2
  return { hasDeliverable: weight >= 1, weight, fences, steps, commands, tokenOnly }
}
