import { Request, Response, NextFunction } from 'express'

export interface JwtPayload {
  id: string | number
  email?: string
  role?: string
  [key: string]: unknown
}

export interface AuthRequest extends Request {
  user: JwtPayload
}

export interface AuthOptions {
  secret: string
  roles?: string[]
  algorithms?: string[]
}

export type ValidationType = 'string' | 'number' | 'boolean' | 'email' | 'url' | 'uuid' | 'array' | 'object'

export interface ValidationRule {
  type: ValidationType
  required?: boolean
  min?: number
  max?: number
  pattern?: RegExp
  enum?: (string | number)[]
  custom?: (value: unknown, req: Request) => boolean | Promise<boolean>
}

export interface ValidationSchema {
  body?: Record<string, ValidationRule>
  query?: Record<string, ValidationRule>
  params?: Record<string, ValidationRule>
}

export interface RateLimitOptions {
  max?: number
  window?: string
  keyGenerator?: (req: Request) => string
  skip?: (req: Request, res: Response) => boolean
  message?: string
}

export interface LoggerOptions {
  format?: 'simple' | 'detailed'
  skip?: (req: Request, res: Response) => boolean
}

export type Middleware = (req: Request, res: Response, next: NextFunction) => void | Promise<void>
