import { Request, Response, NextFunction } from 'express'
import { RateLimitOptions } from '../types'
import { ApiError } from '../utils/ApiError'

interface RateLimitEntry {
  count: number
  resetTime: number
}

const store = new Map<string, RateLimitEntry>()

function parseWindow(window: string): number {
  const match = window.match(/^(\d+)(s|m|h)$/)
  if (!match) return 15 * 60 * 1000

  const value = parseInt(match[1], 10)
  const unit = match[2]

  switch (unit) {
    case 's':
      return value * 1000
    case 'm':
      return value * 60 * 1000
    case 'h':
      return value * 60 * 60 * 1000
    default:
      return 15 * 60 * 1000
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim()
  }
  return req.ip || req.socket.remoteAddress || 'unknown'
}

export function rateLimit(options: RateLimitOptions = {}) {
  const {
    max = 100,
    window = '15m',
    keyGenerator = getClientIp,
    skip,
    message = 'Too many requests, please try again later',
  } = options

  const windowMs = parseWindow(window)

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skip && skip(req, res)) {
      next()
      return
    }

    const key = keyGenerator(req)
    const now = Date.now()

    let entry = store.get(key)

    if (!entry || now > entry.resetTime) {
      entry = {
        count: 0,
        resetTime: now + windowMs,
      }
    }

    entry.count++
    store.set(key, entry)

    const remaining = Math.max(0, max - entry.count)
    const resetSeconds = Math.ceil((entry.resetTime - now) / 1000)

    res.setHeader('X-RateLimit-Limit', max)
    res.setHeader('X-RateLimit-Remaining', remaining)
    res.setHeader('X-RateLimit-Reset', resetSeconds)

    if (entry.count > max) {
      res.setHeader('Retry-After', resetSeconds)
      next(ApiError.tooManyRequests(message))
      return
    }

    next()
  }
}

// Cleanup old entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetTime) {
      store.delete(key)
    }
  }
}, 60 * 1000)
