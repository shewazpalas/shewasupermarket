import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache, invalidateScopes } from "../config/redis.js";

// 1. Get low stock products
const getLowStock = asyncHandler(async (req, res) => {
  const threshold = parseInt(req.query.threshold, 10) || 5;

  const lowStockProducts = await withCache(res, `inventory:low-stock:${threshold}`, 120, async () => {
    return prisma.product.findMany({
      where: {
        stock: { lte: threshold },
      },
      include: {
        category: true,
      },
      orderBy: {
        stock: "asc",
      },
    });
  });

  res.status(200).json(lowStockProducts);
});

// 2. Restock / Adjust Product Stock (እቃ ወደ ስቶክ ማስገባት)
const adjustStock = asyncHandler(async (req, res) => {
  const { productId, quantity, type = "add" } = req.body; // type: "add" or "set"

  const product = await prisma.product.findUnique({
    where: { id: parseInt(productId, 10) },
  });

  if (!product) {
    res.status(404);
    throw new Error("እቃው አልተገኘም!");
  }

  const qty = parseInt(quantity, 10);
  const newStock = type === "add" ? product.stock + qty : qty;

  if (newStock < 0) {
    res.status(400);
    throw new Error("ስቶክ ከ 0 በታች ሊሆን አይችልም!");
  }

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: { stock: newStock },
  });

  await invalidateScopes("products", "inventory", "dashboard", "reports");

  res.status(200).json({
    message: "ስቶክ በተሳካ ሁኔታ ተሻሽሏል!",
    product: updated,
  });
});

export default {
  getLowStock,
  adjustStock,
};
