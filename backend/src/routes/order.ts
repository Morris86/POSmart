import express from "express"

import {
    get_all,

    get_order,
    post_order,
    delete_order,
    put_order
} from "../controllers/order"
import { authenticateToken, requireRole, requireStripeAccount } from "../middlewares/auth"

const router = express.Router()

router.route("/all")
    .get(authenticateToken, requireStripeAccount, get_all)

router.route("/")
    .get(authenticateToken, requireStripeAccount, get_all)
    .post(authenticateToken, requireStripeAccount, post_order)
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_order)
    .put(authenticateToken, requireStripeAccount, put_order)

export default router
