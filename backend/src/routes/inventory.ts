import express from "express"

import {
    get_all,

    get_item,
    post_item,
    delete_item,
    put_item
} from "../controllers/inventory"

const router = express.Router()

router.route("/all")
    .get(get_all)

router.route("/item")
    .get(get_item)
    .post(post_item)
    .delete(delete_item)
    .put(put_item)

export default router
