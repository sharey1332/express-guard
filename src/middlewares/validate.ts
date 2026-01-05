import { Request, Response, NextFunction } from 'express'
import { ValidationSchema, ValidationRule, ValidationType } from '../types'
import { ApiError } from '../utils/ApiError'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_REGEX = /^https?:\/\/.+/
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function validateType(value: unknown, type: ValidationType): boolean {
  switch (type) {
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && !isNaN(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'email':
      return typeof value === 'string' && EMAIL_REGEX.test(value)
    case 'url':
      return typeof value === 'string' && URL_REGEX.test(value)
    case 'uuid':
      return typeof value === 'string' && UUID_REGEX.test(value)
    case 'array':
      return Array.isArray(value)
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value)
    default:
      return false
  }
}

async function validateField(
  field: string,
  value: unknown,
  rule: ValidationRule,
  req: Request
): Promise<string | null> {
  if (value === undefined || value === null || value === '') {
    if (rule.required) {
      return `${field} is required`
    }
    return null
  }

  if (!validateType(value, rule.type)) {
    return `${field} must be a valid ${rule.type}`
  }

  if (rule.min !== undefined) {
    if (rule.type === 'string' && typeof value === 'string' && value.length < rule.min) {
      return `${field} must be at least ${rule.min} characters`
    }
    if (rule.type === 'number' && typeof value === 'number' && value < rule.min) {
      return `${field} must be at least ${rule.min}`
    }
    if (rule.type === 'array' && Array.isArray(value) && value.length < rule.min) {
      return `${field} must have at least ${rule.min} items`
    }
  }

  if (rule.max !== undefined) {
    if (rule.type === 'string' && typeof value === 'string' && value.length > rule.max) {
      return `${field} must be at most ${rule.max} characters`
    }
    if (rule.type === 'number' && typeof value === 'number' && value > rule.max) {
      return `${field} must be at most ${rule.max}`
    }
    if (rule.type === 'array' && Array.isArray(value) && value.length > rule.max) {
      return `${field} must have at most ${rule.max} items`
    }
  }

  if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
    return `${field} has invalid format`
  }

  if (rule.enum && !rule.enum.includes(value as string | number)) {
    return `${field} must be one of: ${rule.enum.join(', ')}`
  }

  if (rule.custom) {
    try {
      const result = await rule.custom(value, req)
      if (!result) {
        return `${field} is invalid`
      }
    } catch (error) {
      if (error instanceof Error) {
        return error.message
      }
      return `${field} is invalid`
    }
  }

  return null
}

export function validate(schema: ValidationSchema) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const errors: Record<string, string> = {}

    const sources: Array<{ key: keyof ValidationSchema; data: Record<string, unknown> }> = [
      { key: 'body', data: req.body || {} },
      { key: 'query', data: req.query as Record<string, unknown> },
      { key: 'params', data: req.params },
    ]

    for (const { key, data } of sources) {
      const rules = schema[key]
      if (!rules) continue

      for (const [field, rule] of Object.entries(rules)) {
        const error = await validateField(field, data[field], rule, req)
        if (error) {
          errors[field] = error
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      next(new ApiError(JSON.stringify(errors), 422))
      return
    }

    next()
  }
}
