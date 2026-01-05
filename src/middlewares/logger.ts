import { Request, Response, NextFunction } from 'express'
import { LoggerOptions } from '../types'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}b`
  return `${(bytes / 1024).toFixed(1)}kb`
}

function getStatusColor(status: number): string {
  if (status >= 500) return '\x1b[31m' // red
  if (status >= 400) return '\x1b[33m' // yellow
  if (status >= 300) return '\x1b[36m' // cyan
  if (status >= 200) return '\x1b[32m' // green
  return '\x1b[0m' // reset
}

const RESET = '\x1b[0m'
const DIM = '\x1b[2m'

export function logger(options: LoggerOptions = {}) {
  const { format = 'simple', skip } = options

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skip && skip(req, res)) {
      next()
      return
    }

    const startTime = Date.now()

    const originalSend = res.send
    let responseSize = 0

    res.send = function (body): Response {
      if (body) {
        responseSize = Buffer.isBuffer(body) ? body.length : Buffer.byteLength(body)
      }
      return originalSend.call(this, body)
    }

    res.on('finish', () => {
      const duration = Date.now() - startTime
      const statusColor = getStatusColor(res.statusCode)

      if (format === 'detailed') {
        const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19)
        console.log(
          `${DIM}[${timestamp}]${RESET} ${req.method} ${req.originalUrl} ${statusColor}${res.statusCode}${RESET} ${duration}ms - ${formatBytes(responseSize)}`
        )
      } else {
        console.log(
          `${req.method} ${req.originalUrl} ${statusColor}${res.statusCode}${RESET} ${duration}ms`
        )
      }
    })

    next()
  }
}
