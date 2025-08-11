import { Router } from "express";
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
} from "../controllers/order.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdminJWT } from "../middlewares/admin.middleware.js";

const router = Router();


router.post("/create", verifyJWT, createOrder);
router.get("/", verifyJWT, getUserOrders);
router.get("/all", verifyJWT, verifyAdminJWT, getAllOrders);
router.get("/:orderId", verifyJWT, getOrderById);

export default router;
