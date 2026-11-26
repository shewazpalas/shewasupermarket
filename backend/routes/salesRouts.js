import express from "express";
import salesController from "../contlrollers/salesController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Only Admin and Manager can see overall sales financial summary
router.get("/summary", verifyToken, requireRole("admin", "manager"), salesController.getSalesSummary);

export default router;
