import { Router } from "express";
import {
  addToCart,
  removeFromCart,
  getCart,
} from "../controllers/cart.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);


router.get("/", getCart);
router.post("/add-item", addToCart);
router.delete("/remove-item/:itemId", removeFromCart);

export default router;
