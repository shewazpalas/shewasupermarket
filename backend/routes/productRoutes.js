import express from "express";
import productController from "../contlrollers/productController.js";
import { verifyToken, requireRole } from "../middleware/permission.js";

const router = express.Router();

// 1. Get all products (open for browsing catalog & POS scanning)
router.get("/", productController.getProducts);

// 2. Get product by barcode (Scanner support for Supermarket POS)
router.get("/barcode/:barcode", productController.getProductByBarcode);

// 3. Get single product by ID
router.get("/:id", productController.getProductById);

// 4. Create new product (Only Admin and Manager)
router.post("/", verifyToken, requireRole("admin", "manager"), productController.createProduct);

// 5. Update product by ID (Only Admin and Manager)
router.put("/:id", verifyToken, requireRole("admin", "manager"), productController.updateProduct);
router.patch("/:id", verifyToken, requireRole("admin", "manager"), productController.updateProduct);

// 6. Delete product by ID (Only Admin and Manager)
router.delete("/:id", verifyToken, requireRole("admin", "manager"), productController.deleteProduct);

export default router;
