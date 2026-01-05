export class ApiError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true
    Object.setPrototypeOf(this, ApiError.prototype)
    Error.captureStackTrace(this, this.constructor)
  }

  static badRequest(message: string = 'Bad request'): ApiError {
    return new ApiError(message, 400)
  }

  static unauthorized(message: string = 'Unauthorized'): ApiError {
    return new ApiError(message, 401)
  }

  static forbidden(message: string = 'Forbidden'): ApiError {
    return new ApiError(message, 403)
  }

  static notFound(message: string = 'Not found'): ApiError {
    return new ApiError(message, 404)
  }

  static tooManyRequests(message: string = 'Too many requests'): ApiError {
    return new ApiError(message, 429)
  }

  static internal(message: string = 'Internal server error'): ApiError {
    return new ApiError(message, 500)
  }
}
