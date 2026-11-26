import express from "express";
import inventoryController from "../contlrollers/inventoryConroller.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Only Admin and Manager can monitor low-stock and adjust inventory counts
router.use(verifyToken, requireRole("admin", "manager"));

router.get("/low-stock", inventoryController.getLowStock);
router.post("/adjust", inventoryController.adjustStock);

export default router;
