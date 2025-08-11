import { Router } from "express";
import { getHomepageItems } from "../controllers/item.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.route("/gethomepageitems").get(getHomepageItems);

export default router;