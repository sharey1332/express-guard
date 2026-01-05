import { Request, Response, NextFunction, ErrorRequestHandler } from 'express'
import { ApiError } from '../utils/ApiError'

interface ErrorResponse {
  success: false
  error: {
    message: string
    code: number
    details?: unknown
  }
}

export function errorHandler(): ErrorRequestHandler {
  return (err: Error, req: Request, res: Response, _next: NextFunction): void => {
    let statusCode = 500
    let message = 'Internal server error'
    let details: unknown = undefined

    if (err instanceof ApiError) {
      statusCode = err.statusCode
      message = err.message

      // Parse validation errors
      if (statusCode === 422) {
        try {
          details = JSON.parse(err.message)
          message = 'Validation failed'
        } catch {
          // Keep original message
        }
      }
    } else if (err instanceof SyntaxError && 'body' in err) {
      statusCode = 400
      message = 'Invalid JSON'
    }

    const response: ErrorResponse = {
      success: false,
      error: {
        message,
        code: statusCode,
      },
    }

    if (details) {
      response.error.details = details
    }

    if (process.env.NODE_ENV === 'development' && !(err instanceof ApiError)) {
      response.error.details = {
        stack: err.stack,
        name: err.name,
      }
    }

    res.status(statusCode).json(response)
  }
}
