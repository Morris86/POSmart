import { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { UserService } from '../services/UserService'
import { AuthPayload } from '../middlewares/auth'
import { RestaurantService } from '../services/RestaurantService'

const user_service = new UserService()
const restaurant_service = new RestaurantService()

const VALID_ROLES = ['OWNER', 'SERVER'] as const

// Pre-computed at startup to equalize login response time regardless of whether
// the username exists.  bcrypt.compare against this hash takes the same ~100 ms
// as comparing against a real hash, preventing username enumeration via timing.
const DUMMY_HASH = bcrypt.hashSync('timing-equalization-dummy', 10)

if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET environment variable must be set in production')
    }
    console.warn('WARNING: JWT_SECRET not set, using insecure dev-secret')
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

function stripPassword<T extends { password?: any }>(user: T): Omit<T, 'password'> {
    const { password, ...rest } = user
    return rest
}

// Prisma unique constraint violation (P2002) — username already taken
function isUniqueConstraintError(err: unknown): boolean {
    return (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as any).code === 'P2002'
    )
}

export const get_user = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        if (isNaN(id)) {
            return res.status(400).json({
                code: "BadRequest",
                message: "id must be a number",
            })
        }

        const requestingUser = (req as any).user as AuthPayload
        const user = await user_service.findById(id)

        // Return 404 for both non-existent users and cross-restaurant lookups to
        // avoid leaking whether an ID exists in a different tenant's data set.
        if (!user || user.restaurantId !== requestingUser.restaurantId) {
            return res.status(404).json({
                code: "NotFound",
                message: "user not found",
            })
        }

        return res.status(200).json(stripPassword(user))
    } catch (err: unknown) {
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

export const get_all = async (req: Request, res: Response) => {
    try {
        const requestingUser = (req as any).user as AuthPayload
        // Scoped to the requesting user's restaurant — prevents cross-tenant enumeration
        const users = await user_service.findAllByRestaurant(requestingUser.restaurantId)
        return res.status(200).json(users.map(stripPassword))
    } catch (err: unknown) {
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

export const put_user = async (req: Request, res: Response) => {
    try {
        const id = Number(req.body.id)
        if (isNaN(id)) {
            return res.status(400).json({
                code: "BadRequest",
                message: "id must be a number",
            })
        }

        const requestingUser = (req as any).user as AuthPayload

        // Users may only update their own account; OWNERs may update any account
        if (requestingUser.id !== id && requestingUser.role !== 'OWNER') {
            return res.status(403).json({
                code: "Forbidden",
                message: "you can only update your own account",
            })
        }

        // Only OWNERs may change roles
        if (req.body.role !== undefined && requestingUser.role !== 'OWNER') {
            return res.status(403).json({
                code: "Forbidden",
                message: "only owners can change roles",
            })
        }

        // Validate the new role value even for OWNERs; prevents Prisma enum errors
        if (req.body.role !== undefined && !VALID_ROLES.includes(req.body.role)) {
            return res.status(400).json({
                code: "BadRequest",
                message: `role must be one of: ${VALID_ROLES.join(', ')}`,
            })
        }

        // restaurantId is immutable through this API — prevents cross-tenant self-reassignment
        if (req.body.restaurantId !== undefined) {
            return res.status(400).json({
                code: "BadRequest",
                message: "restaurantId cannot be changed",
            })
        }

        const existing = await user_service.findById(id)

        // Return 404 for non-existent users AND for users outside this restaurant.
        // OWNERs cannot edit users from other tenants.
        if (!existing || existing.restaurantId !== requestingUser.restaurantId) {
            return res.status(404).json({
                code: "NotFound",
                message: "user not found",
            })
        }

        const updateData = { ...req.body }
        if (updateData.password) {
            if (!/^\d{4}$/.test(updateData.password)) {
                return res.status(400).json({
                    code: "BadRequest",
                    message: "password must be a 4-digit code",
                })
            }
            updateData.password = await bcrypt.hash(updateData.password, 10)
        }
        const updated = await user_service.updateUser(id, updateData)
        return res.status(200).json(stripPassword(updated))
    } catch (err: unknown) {
        if (isUniqueConstraintError(err)) {
            return res.status(409).json({
                code: "Conflict",
                message: "username already taken",
            })
        }
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

export const delete_user = async (req: Request, res: Response) => {
    try {
        const id = Number(req.body.id)
        if (isNaN(id)) {
            return res.status(400).json({
                code: "BadRequest",
                message: "id must be a number",
            })
        }

        const requestingUser = (req as any).user as AuthPayload

        // Users may only delete their own account; OWNERs may delete any account
        if (requestingUser.id !== id && requestingUser.role !== 'OWNER') {
            return res.status(403).json({
                code: "Forbidden",
                message: "you can only delete your own account",
            })
        }

        const target = await user_service.findById(id)

        // Return 404 for non-existent users AND cross-restaurant targets.
        // Prevents OWNERs from deleting users that belong to other tenants.
        if (!target || target.restaurantId !== requestingUser.restaurantId) {
            return res.status(404).json({
                code: "NotFound",
                message: "user not found",
            })
        }

        await user_service.deleteUser(id)
        return res.status(204).send()
    } catch (err: unknown) {
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}


export const register = async (req: Request, res: Response) => {
    try {
        const { name, username, password, role, resId } = req.body

        if (!name || !username || !password || !role || !resId) {
            return res.status(400).json({
                code: "BadRequest",
                message: "name, username, password, role, and restaurantId are required",
            })
        }
        if (!VALID_ROLES.includes(role)) {
            return res.status(400).json({
                code: "BadRequest",
                message: `role must be one of: ${VALID_ROLES.join(', ')}`,
            })
        }

        if (!/^\d{4}$/.test(password)) {
            return res.status(400).json({
                code: "BadRequest",
                message: "password must be a 4-digit code",
            })
        }

        const existing = await user_service.findByUsername(username)
        if (existing) {
            return res.status(409).json({
                code: "Conflict",
                message: "username already exists",
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await user_service.createUser({ name, username, password: hashedPassword, role, restaurantId: resId })
        const restaurant = await restaurant_service.findById(resId)
        const stripe_account_id = restaurant ? restaurant.stripeId : ""
        const token = jwt.sign({ id: user.id, name: user.name, username: user.username, role: user.role, stripe_account_id }, JWT_SECRET, { expiresIn: '8h' })

        return res.status(201).json({ user: stripPassword(user), token })
    } catch (err: unknown) {
        // Race condition: two concurrent registrations with the same username both
        // pass the findByUsername check, then one hits the DB unique constraint
        if (isUniqueConstraintError(err)) {
            return res.status(409).json({
                code: "Conflict",
                message: "username already exists",
            })
        }
        console.log(err)
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body

        if (!username || !password) {
            return res.status(400).json({
                code: "BadRequest",
                message: "username and password are required",
            })
        }

        const user = await user_service.findByUsername(username)

        console.log(user)

        // Always run bcrypt.compare even when the user doesn't exist.
        // Without this, a missing user returns in ~5 ms while a wrong password
        // takes ~100 ms, letting an attacker enumerate valid usernames via timing.
        const passwordMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH)

        if (!user || !passwordMatch) {
            return res.status(401).json({
                code: "Unauthorized",
                message: "invalid username or password",
            })
        }

        const restaurant = await restaurant_service.findById(user.restaurantId)

        const stripe_account_id = restaurant ? restaurant.stripeId : ""

        const token = jwt.sign({ id: user.id, name: user.name, username: user.username, role: user.role, stripe_account_id }, JWT_SECRET, { expiresIn: '8h' })

        return res.status(200).json({ user: stripPassword(user), token })
    } catch (err: unknown) {
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

export const logout = async (req: Request, res: Response) => {
    // JWT is stateless — client discards the token
    return res.status(200).json({ message: "logged out" })
}

export const delete_by_code = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body

        if (!username || !password) {
            return res.status(400).json({
                code: "BadRequest",
                message: "username and password are required",
            })
        }

        const requestingUser = (req as any).user as AuthPayload

        // The JWT bearer must match the account being deleted — prevents using
        // a valid token to delete a different user who happens to share their PIN
        if (requestingUser.username !== username) {
            return res.status(403).json({
                code: "Forbidden",
                message: "you can only delete your own account",
            })
        }

        const user = await user_service.findByUsername(username)
        if (!user) {
            return res.status(401).json({
                code: "Unauthorized",
                message: "invalid username or password",
            })
        }

        const passwordMatch = await bcrypt.compare(password, user.password)
        if (!passwordMatch) {
            return res.status(401).json({
                code: "Unauthorized",
                message: "invalid username or password",
            })
        }

        await user_service.deleteUser(user.id)
        return res.status(204).send()
    } catch (err: unknown) {
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        })
    }
}

const get_res_id = (req: Request) => {
    return Number(req.headers['restaurantid'])
}