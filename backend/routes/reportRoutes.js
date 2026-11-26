import express from "express";
import reportController from "../contlrollers/reportController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Only Admin and Manager can access financial and inventory reports
router.use(verifyToken, requireRole("admin", "manager"));

router.get("/sales", reportController.getSalesReport);
router.get("/inventory", reportController.getInventoryReport);
router.get("/top-products", reportController.getTopSellingReport);
router.get("/customers", reportController.getCustomerReport);

export default router;
