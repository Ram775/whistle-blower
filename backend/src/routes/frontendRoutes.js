import express from "express";
import {
  accountLogin,
  logout,
  checkCorrectPassword,
  getRegistrationData,
  getCustomerProfile,
} from "../controllers/FrontendController.js";
import {
  accountLoginValidator,
  checkCorrectPasswordValidator,
} from "../validators/frontendValidator.js";
import { loginLimiter, checkBlockedIP } from "../middlewares/rateLimiter.js";
import { auth, allowRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// IP Block Check
router.use(checkBlockedIP);

// Public Routes
router.post(
  "/account_login",
  accountLoginValidator,
  loginLimiter,
  accountLogin,
);
router.post(
  "/check_correct_password",
  checkCorrectPasswordValidator,
  checkCorrectPassword,
);
router.get("/registration-data", getRegistrationData);
router.get("/profile", auth, allowRoles(3), getCustomerProfile);
router.post("/logout", auth, allowRoles(3), logout);

export default router;
