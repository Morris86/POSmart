import express from "express"

import {
    get_all,
    get_user,
    put_user,
    delete_user,
    login,
    logout,
    register,
    delete_by_code,
} from "../controllers/user"
import { authenticateToken } from "../middlewares/auth"
import { upload } from "../middlewares/upload"

const router = express.Router()

// Public routes
router.route("/login")
    .post(upload.none(), login)

router.route("/logout")
    .post(logout)

router.route("/register")
    .post(register, upload.none())

// Protected routes
router.route("/all")
    .get(authenticateToken, get_all)

router.route("/delete")
    .delete(authenticateToken, delete_by_code)

router.route("/:id")
    .get(authenticateToken, get_user)

router.route("/")
    .put(authenticateToken, put_user)
    .delete(authenticateToken, delete_user)

export default router
