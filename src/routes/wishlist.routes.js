import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
} from "../controllers/wishlist.controller.js";

const router = Router();

router.use(verifyJWT);

router.route("/add").post(addToWishlist);
router.route("/remove").post(removeFromWishlist);
router.route("/get").get(getWishlist);

export default router;