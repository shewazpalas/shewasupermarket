import express from "express";
import settingController from "../contlrollers/settingController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Store Settings
router.get("/store", verifyToken, requireRole("admin", "manager"), settingController.getStoreSettings);
router.put("/store", verifyToken, requireRole("admin"), settingController.updateStoreSettings);

// User Profile Settings: Any logged-in user can update their own details
router.put("/user", verifyToken, settingController.updateUserSettings);

export default router;
