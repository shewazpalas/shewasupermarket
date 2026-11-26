import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache } from "../config/redis.js";

// Dashboard Statistics for Supermarket Manager / Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await withCache(res, "dashboard:stats", 60, async () => {
    // 1. Total Products Count
    const totalProducts = await prisma.product.count();

    // 2. Low Stock Products Count (<= 5)
    const lowStockProducts = await prisma.product.count({
      where: {
        stock: { lte: 5 },
      },
    });

    // 3. Total Customers Count
    const totalCustomers = await prisma.user.count({
      where: { role: "customer" },
    });

    // 4. Total Orders Count
    const totalOrders = await prisma.order.count();

    // 5. Total Sales Revenue
    const revenueAggregate = await prisma.order.aggregate({
      _sum: {
        totalAmount: true,
      },
      where: {
        status: { not: "cancelled" },
      },
    });

    const totalRevenue = revenueAggregate._sum.totalAmount || 0;

    // 6. Recent 5 Orders
    const recentOrders = await prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });

    return {
      totalProducts,
      lowStockProducts,
      totalCustomers,
      totalOrders,
      totalRevenue,
      recentOrders,
    };
  });

  res.status(200).json(stats);
});

export default {
  getDashboardStats,
};
