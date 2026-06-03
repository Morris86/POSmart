import express from "express"
const router = express.Router()

import {
    get_all,

    get_item,
    post_item,
    delete_item,
    put_item,

    get_subitem,
    post_subitem,
    delete_subitem,
    put_subitem,

    getNavItems,
    getNavItemById,
    post_navitem,
    delete_navitem,
    put_navitem,
    get_subgroup,
    get_all_subitems,
    get_all_subgroups,
    post_subgroup,
    delete_subgroup,
    put_subgroup
} from "../controllers/item"
import { authenticateToken, requireRole, requireStripeAccount } from "../middlewares/auth"
import { upload } from "../middlewares/upload"

router.use((req, res, next) => {
  console.log("=== ITEM ROUTE DEBUG ===");
  console.log("Method:", req.method);
  console.log("Content-Type:", req.get("content-type"));
  console.log("Body (before multer):", req.body);
  console.log("========================");
  next();
});

router.route("/")
    .post(authenticateToken, requireRole('OWNER'), requireStripeAccount, upload.single("image"), post_item)
    .put(authenticateToken, requireRole('OWNER'), requireStripeAccount, upload.single("image"), put_item)


router.route("/all")
    .get(authenticateToken, requireStripeAccount, get_all)


router.route("/subgroup")
    .get(authenticateToken, requireStripeAccount, get_all_subgroups)
    .post(authenticateToken, requireRole('OWNER'), requireStripeAccount, post_subgroup)
    .put(authenticateToken, requireRole('OWNER'), requireStripeAccount, put_subgroup)

router.route("/subitem")
    .get(authenticateToken, requireStripeAccount, get_all_subitems)
    .post(authenticateToken, requireRole('OWNER'), requireStripeAccount, post_subitem)
    .put(authenticateToken, requireRole('OWNER'), requireStripeAccount, put_subitem)

router.route("/navitem")
    .get(authenticateToken, requireStripeAccount, getNavItems)
    .post(authenticateToken, requireRole('OWNER'), requireStripeAccount, post_navitem)
    .put(authenticateToken, requireRole('OWNER'), requireStripeAccount, put_navitem)

router.route("/:id")
    .get(authenticateToken, requireStripeAccount, get_item)
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_item)

router.route("/subgroup/:id")
    .get(authenticateToken, requireStripeAccount, get_subgroup)
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_subgroup)

router.route("/subitem/:id")
    .get(authenticateToken, requireStripeAccount, get_subitem)
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_subitem)

router.route("/navitem/:id")
    .get(authenticateToken, requireStripeAccount, getNavItemById)
    .delete(authenticateToken, requireRole('OWNER'), requireStripeAccount, delete_navitem)

export default router
