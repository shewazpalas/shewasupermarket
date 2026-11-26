import express from "express";
import customerController from "../contlrollers/customerController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Staff (Admin, Manager, Cashier) can view, create, and update customers
router.get("/", verifyToken, requireRole("admin", "manager", "cashier"), customerController.getCustomers);
router.get("/:id", verifyToken, requireRole("admin", "manager", "cashier"), customerController.getCustomerById);
router.post("/", verifyToken, requireRole("admin", "manager", "cashier"), customerController.createCustomer);
router.put("/:id", verifyToken, requireRole("admin", "manager", "cashier"), customerController.updateCustomer);
router.patch("/:id", verifyToken, requireRole("admin", "manager", "cashier"), customerController.updateCustomer);

// Deleting customer records is restricted to Admin and Manager
router.delete("/:id", verifyToken, requireRole("admin", "manager"), customerController.deleteCustomer);

export default router;
