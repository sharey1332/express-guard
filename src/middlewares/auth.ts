import { Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { AuthOptions, AuthRequest, JwtPayload } from '../types'
import { ApiError } from '../utils/ApiError'

export function auth(options: AuthOptions) {
  const { secret, roles = [], algorithms = ['HS256'] } = options

  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    try {
      const authHeader = req.headers.authorization

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw ApiError.unauthorized('No token provided')
      }

      const token = authHeader.slice(7)

      const decoded = jwt.verify(token, secret, {
        algorithms: algorithms as jwt.Algorithm[],
      }) as JwtPayload

      if (roles.length > 0 && decoded.role && !roles.includes(decoded.role)) {
        throw ApiError.forbidden('Insufficient permissions')
      }

      req.user = decoded
      next()
    } catch (error) {
      if (error instanceof ApiError) {
        next(error)
        return
      }

      if (error instanceof jwt.TokenExpiredError) {
        next(ApiError.unauthorized('Token expired'))
        return
      }

      if (error instanceof jwt.JsonWebTokenError) {
        next(ApiError.unauthorized('Invalid token'))
        return
      }

      next(ApiError.unauthorized('Authentication failed'))
    }
  }
}
