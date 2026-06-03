import express from "express";
import { get_items_by_popularity, get_popular_option_combinations } from "../controllers/analytics";
import { authenticateToken } from "../middlewares/auth";

const router = express.Router();

router.route("/items/popularity")
  .get(authenticateToken, get_items_by_popularity);

router.route("/options/combinations")
  .get(authenticateToken, get_popular_option_combinations);

export default router;
