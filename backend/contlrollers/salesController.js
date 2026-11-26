import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache } from "../config/redis.js";

// Sales Reports & Analytics
const getSalesSummary = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateKey = today.toISOString().slice(0, 10);

  const summary = await withCache(res, `sales:summary:${dateKey}`, 60, async () => {
    // 1. Today's Total Sales
    const todaySales = await prisma.order.aggregate({
      _sum: {
        totalAmount: true,
      },
      _count: {
        id: true,
      },
      where: {
        createdAt: { gte: today },
        status: { not: "cancelled" },
      },
    });

    // 2. Total Sales by Payment Method (Cash, Telebirr, CBE)
    const paymentBreakdown = await prisma.order.groupBy({
      by: ["paymentMethod"],
      _sum: {
        totalAmount: true,
      },
      _count: {
        id: true,
      },
      where: {
        status: { not: "cancelled" },
      },
    });

    // 3. Top 5 Best Selling Products
    const topItems = await prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: 5,
    });

    // Fetch product details for the top items
    const productIds = topItems.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const topSellingProducts = topItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      return {
        product: prod,
        totalSold: item._sum.quantity,
      };
    });

    return {
      todayRevenue: todaySales._sum.totalAmount || 0,
      todayOrderCount: todaySales._count.id || 0,
      paymentBreakdown,
      topSellingProducts,
    };
  });

  res.status(200).json(summary);
});

export default {
  getSalesSummary,
};
