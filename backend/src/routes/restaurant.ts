import express from "express"

import {
  get_all,
  update_restaurant,
  delete_change,
  create_restaurant
} from "../controllers/restaurant"
import { authenticateToken, requireRole, requireStripeAccount } from "../middlewares/auth"

const router = express.Router()

router.route("/")
  .get(get_all)

router.route("/res")
  .post(create_restaurant)
  .put(authenticateToken, requireRole('OWNER'), requireStripeAccount, update_restaurant)

router.route("/:id")
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_change)

export default router