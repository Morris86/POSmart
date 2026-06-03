import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../../prisma/prisma.config'
import { UserService } from '../services/UserService'

if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET environment variable must be set in production')
    }
    console.warn('WARNING: JWT_SECRET not set, using insecure dev-secret')
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

export interface AuthPayload {
    id: number
    username: string
    role: 'OWNER' | 'SERVER'
    restaurantId: number
    name: string,
    stripe_account_id: string
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthPayload
        }
    }
}

export const grabToken = (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers['authorization']

    if (!token) {
        return res.status(401).json({ code: "Unauthorized", message: "No token provided" })
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload
        req.user = decoded
        next()
    } catch (err) {
        return res.status(401).json({ code: "Unauthorized", message: "Invalid or expired token" })
    }
}

export const requireRole = (...roles: AuthPayload['role'][]) =>
    (req: Request, res: Response, next: NextFunction) => {
        const user = (req as any).user as AuthPayload | undefined
        if (!user) {
            res.status(401).json({
                code: "Unauthorized",
                message: "missing token",
            })
            return
        }
        if (!roles.includes(user.role)) {
            res.status(403).json({
                code: "Forbidden",
                message: "insufficient permissions",
            })
            return
        }
        next()
    }

export const requireStripeAccount = (req: Request, res: Response, next: NextFunction) => {
    const user = req.user
    if (!user) {
        res.status(401).json({
            code: "Unauthorized",
            message: "missing token",
        })
        return
    }
    if (!user.stripe_account_id || user.stripe_account_id.length <= 0) {
        res.status(403).json({
            code: "Forbidden",
            message: "No Stripe Account",
        })
        return
    }
    next()
}


export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization']
    const token = authHeader
    if (!token) {
        res.status(401).json({
            code: "Unauthorized",
            message: "missing token",
        })
        return
    }

    // Step 1: verify JWT signature and expiry.  Only HS256 is accepted to
    // prevent algorithm-confusion attacks (e.g. alg:none, RS256 key confusion).
    let decoded: { id: number }
    try {
        decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as { id: number }
    } catch {
        res.status(403).json({
            code: "Forbidden",
            message: "invalid or expired token",
        })
        return
    }

    // Step 2: re-validate the user against the database on every request.
    // This ensures:
    //   • Deleted accounts cannot continue using existing tokens
    //   • Role changes (e.g. OWNER → SERVER) take effect immediately
    //   • req.user.restaurantId is always fresh for tenant isolation
    try {
        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                id: true, username: true, role: true, restaurantId: true, name: true,restaurant: {
                    select: { stripeId: true },
                }
            },
        })
        if (!user) {
            res.status(401).json({
                code: "Unauthorized",
                message: "account no longer exists",
            })
            return
        }
        let reqUser = { ...user, stripe_account_id: user.restaurant.stripeId }
        req.user = reqUser
        next()
    } catch {
        res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}
