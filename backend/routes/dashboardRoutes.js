import express from "express";
import dashboardController from "../contlrollers/dashboardController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Only Admin and Manager can view business dashboard statistics
router.get("/stats", verifyToken, requireRole("admin", "manager"), dashboardController.getDashboardStats);

export default router;
