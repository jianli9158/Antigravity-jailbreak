// 端口探测与自动顺延
//
// 事故背景：默认端口 50100 在某些机器上被别的软件占了（实测被 ArmouryCrate.Service.exe 占），
// 于是 divert start 直接 EADDRINUSE 失败，安装脚本按"代理起不来"回滚 asar —— 用户看到的是
// "装到一半失败"。正确做法是：写 asar 改道**之前**先确认端口可用，被占就顺延到空闲端口，
// 并把新端口写回配置（无 BOM），让 asar 与代理用同一个端口。
import { createServer } from 'node:net'
import { join } from 'node:path'
import { writeJson } from './fs.mjs'
import { ROOT } from './paths.mjs'

/** 这个端口现在能不能绑（绑得上就算空闲，立刻释放） */
export function portFree(port, host = '127.0.0.1', timeoutMs = 700) {
  return new Promise((resolve) => {
    const srv = createServer()
    let done = false
    const finish = (v) => { if (done) return; done = true; try { srv.close() } catch {} ; resolve(v) }
    const timer = setTimeout(() => finish(false), timeoutMs)
    timer.unref && timer.unref()
    srv.once('error', () => { clearTimeout(timer); finish(false) })
    srv.once('listening', () => { clearTimeout(timer); finish(true) })
    try { srv.listen(port, host) } catch { clearTimeout(timer); finish(false) }
  })
}

/** 从 start 往上找一个能用的端口；找不到返回 null */
export async function findFreePort(start, tries = 40, host = '127.0.0.1') {
  for (let p = Number(start); p < Number(start) + tries; p++) {
    if (await portFree(p, host)) return p
  }
  return null
}

/**
 * 保证 divert 端口可用：
 *  - 配置值空闲 → { port, changed:false }
 *  - 被占用 → 顺延到空闲端口；apply 时把新端口写回 agarmor.config.json（UTF-8 无 BOM）
 *  - 一个都找不到 → { port:null, error }
 */
export async function ensureFreePort(cfg, { apply = false, host = '127.0.0.1' } = {}) {
  const want = Number(cfg.divert?.port ?? 50100)
  if (await portFree(want, host)) return { port: want, changed: false, free: true }
  const next = await findFreePort(want + 1, 40, host)
  if (!next) return { port: null, changed: false, free: false, error: 'no-free-port' }
  if (apply) {
    const p = join(ROOT, 'agarmor.config.json')
    // 只写用户可改的字段，不把运行期解析出来的绝对路径（hostRoot/stateDir/...）写进配置
    const plain = {
      divert: { ...(cfg.divert || {}), port: next },
      badge: cfg.badge || { enabled: true },
      banner: cfg.banner || { enabled: true },
      freeze: cfg.freeze || { enabled: true },
      healRetry: cfg.healRetry ?? true,
      hook: cfg.hook || { stopBudget: 1 },
      rules: cfg.rules || { maxBytes: 24576 },
      ensure: cfg.ensure || { settleMs: 180000 },
      watermark: cfg.watermark || { enabled: false },
    }
    writeJson(p, plain) // atomicWrite 走 utf8，不带 BOM
  }
  return { port: next, changed: true, free: true, previous: want }
}
