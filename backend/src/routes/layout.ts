import express from "express"
import { authenticateToken, requireRole } from "../middlewares/auth"
import {
    get_all,
    get_change,
    post_change,
    delete_change,
    put_change,
    add_floor,
    update_floor,
    delete_floor,
    get_all_tables
} from "../controllers/layout"

const router = express.Router()

router.use(authenticateToken)

router.route("/all")
    .get(get_all)

router.route("/all_tables")
    .get(get_all_tables)

router.route("/change")
    .post(requireRole('OWNER'), post_change)
    .put(requireRole('OWNER'), put_change)

router.route("/change_floor")
    .post(requireRole('OWNER'), add_floor)
    .put(requireRole('OWNER'), update_floor)

router.route("/change/:id")
    .get(get_change)
    .delete(requireRole('OWNER'), delete_change)

router.route("/change_floor/:id")
    .delete(requireRole('OWNER'), delete_floor)

export default router
