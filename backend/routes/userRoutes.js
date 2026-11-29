import express from "express";
import userController from "../contlrollers/userConroller.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// Admin and Manager can view users, create staff/users (Manager blocked from creating Admin in controller), and update staff roles
router.get("/", verifyToken, requireRole("admin", "manager"), userController.getUsers);
router.get("/:id", verifyToken, requireRole("admin", "manager"), userController.getUserById);
router.post("/", verifyToken, requireRole("admin", "manager"), userController.createUser);
router.put("/:id/role", verifyToken, requireRole("admin", "manager"), userController.updateUserRole);

// Deleting a user account is strictly reserved for Admin
router.delete("/:id", verifyToken, requireRole("admin"), userController.deleteUser);

export default router;
