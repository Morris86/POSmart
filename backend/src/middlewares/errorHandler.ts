// middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express'

export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err)
  return res.status(500).json({
    error: "InternalServerError",
    message: err.message ?? "An unexpected error occurred."
  })
}