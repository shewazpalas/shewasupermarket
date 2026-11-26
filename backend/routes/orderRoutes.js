import express from "express";
import orderController from "../contlrollers/orderConroller.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// 1. Create order / checkout (Customer or Cashier)
router.post("/", verifyToken, orderController.createOrder);

// 2. Get orders (Customers get their own; Staff get all)
router.get("/", verifyToken, orderController.getOrders);

// 3. Get single order details / receipt
router.get("/:id", verifyToken, orderController.getOrderById);

// 4. Update order status (Staff only)
router.patch("/:id/status", verifyToken, requireRole("admin", "manager", "cashier"), orderController.updateOrderStatus);

export default router;
