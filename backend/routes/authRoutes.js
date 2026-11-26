import express from "express";
import authController from "../contlrollers/authController.js";
import { verifyToken } from "../middleware/permission.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

const authLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 20,
  prefix: "ratelimit:auth",
  message: "በጣም ብዙ የመግቢያ/ምዝገባ ሙከራዎች ተደርገዋል! እባክዎ ከ1 ደቂቃ በኋላ ይሞክሩ።",
});

// Public Auth Endpoints (protected by Redis rate limiting)
router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.post("/forgot-password", authLimiter, authController.forgotPassword);
router.post("/logout", authController.logout);

// Protected Auth Endpoints
router.get("/profile", verifyToken, authController.getProfile);
router.post("/change-password", verifyToken, authController.changePassword);

export default router;
