import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache } from "../config/redis.js";

// 1. Sales Report (የሽያጭ ሪፖርት በቀን፣ በክፍያ ዘዴ ማጣሪያ)
const getSalesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, paymentMethod } = req.query;
  const cacheKey = `reports:sales:${startDate || "all"}:${endDate || "all"}:${paymentMethod || "all"}`;

  const report = await withCache(res, cacheKey, 60, async () => {
    const where = {
      status: { not: "cancelled" },
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    // Orders matching criteria
    const orders = await prisma.order.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, phone: true, email: true },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, barcode: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Aggregate total revenue
    const revenueAgg = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where,
    });

    const totalRevenue = revenueAgg._sum.totalAmount || 0;
    const totalOrders = orders.length;

    // Payment method breakdown
    const paymentBreakdown = await prisma.order.groupBy({
      by: ["paymentMethod"],
      _sum: { totalAmount: true },
      _count: { id: true },
      where,
    });

    return {
      totalRevenue,
      totalOrders,
      averageOrderValue: totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(2) : 0,
      paymentBreakdown,
      orders,
    };
  });

  res.status(200).json(report);
});

// 2. Inventory / Stock Report (የስቶክ እና የንብረት ዋጋ ሪፖርት)
const getInventoryReport = asyncHandler(async (req, res) => {
  const report = await withCache(res, "reports:inventory", 120, async () => {
    const products = await prisma.product.findMany({
      include: {
        category: true,
      },
      orderBy: { stock: "asc" },
    });

    const totalProducts = products.length;
    let totalStockUnits = 0;
    let totalInventoryValue = 0;

    const lowStockItems = [];
    const outOfStockItems = [];

    products.forEach((prod) => {
      const price = parseFloat(prod.price) || 0;
      const stock = prod.stock || 0;

      totalStockUnits += stock;
      totalInventoryValue += price * stock;

      if (stock === 0) {
        outOfStockItems.push(prod);
      } else if (stock <= 5) {
        lowStockItems.push(prod);
      }
    });

    // Category breakdown
    const categoryMap = {};
    products.forEach((prod) => {
      const catName = prod.category ? prod.category.name : "Uncategorized";
      if (!categoryMap[catName]) {
        categoryMap[catName] = { count: 0, totalStock: 0 };
      }
      categoryMap[catName].count += 1;
      categoryMap[catName].totalStock += prod.stock || 0;
    });

    return {
      totalProducts,
      totalStockUnits,
      totalInventoryValue: totalInventoryValue.toFixed(2),
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      lowStockItems,
      outOfStockItems,
      categoryBreakdown: categoryMap,
    };
  });

  res.status(200).json(report);
});

// 3. Top Selling Products Report (በብዛት የተሸጡ እቃዎች)
const getTopSellingReport = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 10;

  const report = await withCache(res, `reports:top-products:${limit}`, 120, async () => {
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
      take: limit,
    });

    const productIds = topItems.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { category: true },
    });

    return topItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const soldQuantity = item._sum.quantity || 0;
      const price = prod ? parseFloat(prod.price) : 0;
      return {
        product: prod,
        totalSold: soldQuantity,
        totalRevenue: (soldQuantity * price).toFixed(2),
      };
    });
  });

  res.status(200).json(report);
});

// 4. Customer Activity Report (የደንበኞች የግዢ እንቅስቃሴ)
const getCustomerReport = asyncHandler(async (req, res) => {
  const customerStats = await withCache(res, "reports:customers", 120, async () => {
    const customers = await prisma.user.findMany({
      where: { role: "customer" },
      include: {
        orders: {
          where: { status: { not: "cancelled" } },
        },
      },
    });

    const stats = customers.map((customer) => {
      const orderCount = customer.orders.length;
      const totalSpent = customer.orders.reduce(
        (sum, order) => sum + parseFloat(order.totalAmount || 0),
        0
      );

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        totalOrders: orderCount,
        totalSpent: totalSpent.toFixed(2),
        registeredAt: customer.createdAt,
      };
    });

    // Sort by highest spender
    stats.sort((a, b) => parseFloat(b.totalSpent) - parseFloat(a.totalSpent));
    return stats;
  });

  res.status(200).json(customerStats);
});

export default {
  getSalesReport,
  getInventoryReport,
  getTopSellingReport,
  getCustomerReport,
};
