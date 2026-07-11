import * as fs from 'fs'
import * as path from 'path'

const LOG_DIR = path.resolve(process.cwd(), 'logs')

function ensureDir(): void {
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true })
    }
  } catch {
    // 忽略目录创建失败，不影响主流程
  }
}

function statusColor(status: number): string {
  if (status >= 500) return '\x1b[31m' // 红
  if (status >= 400) return '\x1b[33m' // 黄
  if (status >= 300) return '\x1b[36m' // 青
  return '\x1b[32m' // 绿
}
const RESET = '\x1b[0m'

/** 写入按天滚动的日志文件（所有环境均写入，作为可持久化存档） */
export function appendLog(type: 'access' | 'audit', obj: Record<string, unknown>): void {
  try {
    ensureDir()
    const day = new Date().toISOString().slice(0, 10)
    const file = path.join(LOG_DIR, `${type}-${day}.log`)
    fs.appendFile(file, JSON.stringify({ ...obj, type }) + '\n', () => undefined)
  } catch {
    // 日志写入失败不影响主流程
  }
}

/** 仅开发环境（非 production）将日志彩色打印到运行终端 */
export function devLog(message: string, color: string): void {
  if (process.env.NODE_ENV === 'production') return
  // eslint-disable-next-line no-console
  console.log(`${color}${message}${RESET}`)
}

/** 开发模式下在终端打印一条 API 访问日志 */
export function devAccessLog(opts: {
  time: string
  method: string
  path: string
  status: number
  latency: number
  ip?: string
  userId?: number
  ua?: string
}): void {
  const { time, method, path, status, latency, ip, userId, ua } = opts
  const line =
    `[${method}] ${status} ${path} ${latency}ms ` +
    `uid=${userId ?? '-'} ip=${ip ?? '-'} ua=${ua ?? '-'} @ ${time}`
  devLog(line, statusColor(status))
}
