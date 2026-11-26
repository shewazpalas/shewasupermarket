import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { hashPassword } from "../utils/passwordUtils.js";
import { withCache, invalidateScopes } from "../config/redis.js";

// 1. Get all customers (with search filter)
const getCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const searchKey = (search || "").trim().toLowerCase() || "all";

  const customers = await withCache(res, `customers:list:${searchKey}`, 120, async () => {
    const where = {
      role: "customer",
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    return prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: { orders: true },
        },
      },
      orderBy: {
        id: "desc",
      },
    });
  });

  res.status(200).json(customers);
});

// 2. Get single customer by ID (with orders history)
const getCustomerById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const customer = await withCache(res, `customers:id:${id}`, 120, async () => {
    const found = await prisma.user.findUnique({
      where: { id: parseInt(id, 10) },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        createdAt: true,
        orders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            items: {
              include: {
                product: true,
              },
            },
          },
        },
      },
    });

    if (!found) {
      res.status(404);
      throw new Error("ደንበኛው አልተገኘም (Customer not found)");
    }

    return found;
  });

  res.status(200).json(customer);
});

// 3. Create a new customer
const createCustomer = asyncHandler(async (req, res) => {
  const { name, phone, email, password = "hashPassword(password)"} = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error("የደንበኛው ስም እና Email ያስፈልጋል!");
  }

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    res.status(400);
    throw new Error("ይህ Email ቀድሞውኑ ተመዝግቧል!");
  }

  const customer = await prisma.user.create({
    data: {
      name,
      phone,
      email,
      password: hashPassword(password),
      role: "customer",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  await invalidateScopes("customers", "users", "dashboard", "reports");

  res.status(201).json(customer);
});

// 4. Update customer
const updateCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, phone, email, password } = req.body;
  const customerId = parseInt(id, 10);

  const existing = await prisma.user.findUnique({
    where: { id: customerId },
  });

  if (!existing) {
    res.status(404);
    throw new Error("ደንበኛው አልተገኘም (Customer not found)");
  }

  // Check email uniqueness if email is changing
  if (email && email !== existing.email) {
    const emailExists = await prisma.user.findUnique({
      where: { email },
    });
    if (emailExists) {
      res.status(400);
      throw new Error("ይህ Email በሌላ ሰው ተመዝግቧል!");
    }
  }

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (phone !== undefined) updateData.phone = phone;
  if (email !== undefined) updateData.email = email;
  if (password !== undefined) updateData.password = hashPassword(password);

  const updated = await prisma.user.update({
    where: { id: customerId },
    data: updateData,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  await invalidateScopes("customers", "users", "orders", "reports");

  res.status(200).json(updated);
});

// 5. Delete customer
const deleteCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customerId = parseInt(id, 10);

  const existing = await prisma.user.findUnique({
    where: { id: customerId },
  });

  if (!existing) {
    res.status(404);
    throw new Error("ደንበኛው አልተገኘም (Customer not found)");
  }

  const deleted = await prisma.user.delete({
    where: { id: customerId },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  await invalidateScopes("customers", "users", "dashboard", "reports");

  res.status(200).json({
    message: "ደንበኛው በተሳካ ሁኔታ ተሰርዟል",
    deletedCustomer: deleted,
  });
});

export default {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
