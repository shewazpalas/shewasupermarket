import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache, invalidateScopes } from "../config/redis.js";

// 1. Create a new Order / Checkout (POS Sale)
const createOrder = asyncHandler(async (req, res) => {
  const {
    userId,
    items, // [{ productId: 1, quantity: 2 }]
    paymentMethod = "cash",
    status = "completed",
  } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error("ቢያንስ አንድ እቃ መመረጥ አለበት (At least one item required)!");
  }

  const targetUserId = userId ? parseInt(userId, 10) : req.user?.id;
  if (!targetUserId) {
    res.status(400);
    throw new Error("User ID ያስፈልጋል!");
  }

  // Process order in a transaction to safely handle stock and order creation
  const newOrder = await prisma.$transaction(async (tx) => {
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = await tx.product.findUnique({
        where: { id: parseInt(item.productId, 10) },
      });

      if (!product) {
        throw new Error(`እቃው አልተገኘም (Product ID ${item.productId} not found)`);
      }

      const qty = parseInt(item.quantity, 10) || 1;

      if (product.stock < qty) {
        throw new Error(
          `በስቶክ ውስጥ በቂ '${product.name}' የለም! (ያለው፡ ${product.stock}፣ የተጠየቀው፡ ${qty})`
        );
      }

      // Reduce stock
      await tx.product.update({
        where: { id: product.id },
        data: { stock: product.stock - qty },
      });

      const unitPrice = parseFloat(product.price);
      totalAmount += unitPrice * qty;

      orderItemsData.push({
        productId: product.id,
        quantity: qty,
        unitPrice,
      });
    }

    // Create Order with its items
    const order = await tx.order.create({
      data: {
        userId: targetUserId,
        totalAmount,
        status,
        paymentMethod,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return order;
  });

  await invalidateScopes("orders", "products", "inventory", "dashboard", "sales", "reports", "customers");

  res.status(201).json({
    message: "ትዕዛዙ / ሽያጩ በተሳካ ሁኔታ ተጠናቋል!",
    order: newOrder,
  });
});

// 2. Get all orders
const getOrders = asyncHandler(async (req, res) => {
  const { status, userId } = req.query;

  // Enforce customer order isolation: Customers can ONLY see their own orders!
  const requesterRole = (req.user?.role || "").toLowerCase();
  const scopeKey = requesterRole === "customer" ? `user_${req.user.id}` : `staff_${userId || "all"}`;
  const cacheKey = `orders:list:${scopeKey}:${status || "all"}`;

  const orders = await withCache(res, cacheKey, 60, async () => {
    const where = {};
    if (status) where.status = status;

    if (requesterRole === "customer") {
      where.userId = req.user.id;
    } else if (userId) {
      where.userId = parseInt(userId, 10);
    }

    return prisma.order.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, phone: true, email: true },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  });

  res.status(200).json(orders);
});

// 3. Get single order by ID (Receipt)
const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const order = await withCache(res, `orders:id:${id}`, 120, async () => {
    const found = await prisma.order.findUnique({
      where: { id: parseInt(id, 10) },
      include: {
        user: {
          select: { id: true, name: true, phone: true, email: true },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!found) {
      res.status(404);
      throw new Error("ትዕዛዙ አልተገኘም (Order not found)");
    }

    return found;
  });

  res.status(200).json(order);
});

// 4. Update order status
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const updated = await prisma.order.update({
    where: { id: parseInt(id, 10) },
    data: { status },
    include: {
      user: {
        select: { id: true, name: true, phone: true, email: true },
      },
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  await invalidateScopes("orders", "dashboard", "sales", "reports", "customers");

  res.status(200).json(updated);
});

export default {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
};
