import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache, invalidateScopes } from "../config/redis.js";
import { hashPassword } from "../utils/passwordUtils.js";

const JWT_SECRET = process.env.JWT_SECRET || "shewa_supermarket_secret_key_2026";

// Helper: Verify if the requester is an Admin or Manager
const verifyAdminOrManager = async (req, res) => {
  if (req.user && req.user.id) {
    const requester = await prisma.user.findUnique({
      where: { id: req.user.id },
    });
    const requesterRole = (requester?.role || req.user.role || "").toLowerCase();
    if (requesterRole !== "admin" && requesterRole !== "manager") {
      res.status(403);
      throw new Error("ይህን እርምጃ ለመፈፀም የአስተዳዳሪ (Admin) ወይም የማናጀር (Manager) ፈቃድ ያስፈልጋል!");
    }
    return requester || req.user;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("ያልተፈቀደ መዳረሻ! እባክዎ መጀመሪያ ይግቡ (Token missing)");
  }

  const token = authHeader.split(" ")[1];
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("ልክ ያልሆነ ወይም ጊዜው ያለፈበት Token!");
  }

  const requester = await prisma.user.findUnique({
    where: { id: decoded.id },
  });

  const requesterRole = (requester?.role || decoded.role || "").toLowerCase();
  if (requesterRole !== "admin" && requesterRole !== "manager") {
    res.status(403);
    throw new Error("ይህን እርምጃ ለመፈፀም የአስተዳዳሪ (Admin) ወይም የማናጀር (Manager) ፈቃድ ያስፈልጋል!");
  }

  return requester || decoded;
};

// 1. Get all system users
const getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const roleKey = role ? role.toLowerCase() : "all";

  const users = await withCache(res, `users:list:${roleKey}`, 120, async () => {
    const where = role ? { role: role.toLowerCase() } : {};
    return prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
      orderBy: { id: "desc" },
    });
  });

  res.status(200).json(users);
});

// 2. Get user by ID
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await withCache(res, `users:id:${id}`, 120, async () => {
    const found = await prisma.user.findUnique({
      where: { id: parseInt(id, 10) },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    if (!found) {
      res.status(404);
      throw new Error("ተጠቃሚው አልተገኘም!");
    }

    return found;
  });

  res.status(200).json(user);
});

// 3. Update user role (Only Admin and Manager are authorized!)
const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  // Verify Admin or Manager authority
  const requester = await verifyAdminOrManager(req, res);
  const requesterRole = (requester?.role || req.user?.role || "").toLowerCase();

  const targetId = parseInt(id, 10);
  const targetUser = await prisma.user.findUnique({
    where: { id: targetId },
  });

  if (!targetUser) {
    res.status(404);
    throw new Error("ተጠቃሚው አልተገኘም!");
  }

  const targetRole = (targetUser.role || "").toLowerCase();
  const formattedRole = (role || "").toLowerCase().trim();

  // Validate allowed roles: admin, manager, cashier, customer
  const validRoles = ["admin", "manager", "cashier", "customer"];
  if (!validRoles.includes(formattedRole)) {
    res.status(400);
    throw new Error(`የተሳሳተ Role! የሚፈቀዱት: ${validRoles.join(", ")}`);
  }

  // CRITICAL: Manager CANNOT manage or modify an Admin user!
  if (requesterRole === "manager" && targetRole === "admin") {
    res.status(403);
    throw new Error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚን Role መቀየር ወይም ማስተዳደር አይችልም!");
  }

  // CRITICAL: Manager CANNOT promote/assign anyone to Admin!
  if (requesterRole === "manager" && formattedRole === "admin") {
    res.status(403);
    throw new Error("ማናጀር (Manager) ተጠቃሚን ወደ Adminነት ማሳደግ አይችልም! ይህ የአስተዳዳሪ (Admin) ብቻ ስልጣን ነው።");
  }

  // Safety: Admin cannot accidentally demote self
  if (requester.id === targetId && targetRole === "admin" && formattedRole !== "admin") {
    res.status(400);
    throw new Error("የራስዎን የአስተዳዳሪ (Admin) Role መቀነስ አይችሉም!");
  }

  const updated = await prisma.user.update({
    where: { id: targetId },
    data: { role: formattedRole },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  await invalidateScopes("users", "customers", "dashboard", "reports");

  res.status(200).json({
    message: `የተጠቃሚው ማዕረግ (Role) ወደ '${formattedRole}' በተሳካ ሁኔታ ተቀይሯል!`,
    user: updated,
  });
});

// 4. Delete user (Only Admin and Manager are authorized!)
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Verify Admin or Manager authority
  const requester = await verifyAdminOrManager(req, res);
  const requesterRole = (requester?.role || req.user?.role || "").toLowerCase();

  const targetId = parseInt(id, 10);
  const targetUser = await prisma.user.findUnique({
    where: { id: targetId },
  });

  if (!targetUser) {
    res.status(404);
    throw new Error("ተጠቃሚው አልተገኘም!");
  }

  // CRITICAL: Manager CANNOT delete an Admin user!
  if (requesterRole === "manager" && (targetUser.role || "").toLowerCase() === "admin") {
    res.status(403);
    throw new Error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚን መሰረዝ አይችልም!");
  }

  // Prevent deleting oneself
  if (requester.id === targetId) {
    res.status(400);
    throw new Error("የራስዎን አካውንት መሰረዝ አይችሉም!");
  }

  const deleted = await prisma.user.delete({
    where: { id: targetId },
  });

  await invalidateScopes("users", "customers", "dashboard", "reports");

  res.status(200).json({
    message: "ተጠቃሚው በተሳካ ሁኔታ ተሰርዟል!",
    user: { id: deleted.id, email: deleted.email },
  });
});

// 5. Create new user / staff (Admin can create any role; Manager can create manager/cashier/customer, NOT admin)
const createUser = asyncHandler(async (req, res) => {
  const requester = await verifyAdminOrManager(req, res);
  const requesterRole = (requester?.role || req.user?.role || "").toLowerCase();

  const { name, phone, email, password, role = "cashier" } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("ስም፣ Email እና Password ያስፈልጋል!");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት!");
  }

  const validRoles = ["admin", "manager", "cashier", "customer"];
  const formattedRole = (role || "cashier").toLowerCase().trim();

  if (!validRoles.includes(formattedRole)) {
    res.status(400);
    throw new Error(`የተሳሳተ Role! የሚፈቀዱት: ${validRoles.join(", ")}`);
  }

  // CRITICAL: Manager CANNOT create an Admin user!
  if (requesterRole === "manager" && formattedRole === "admin") {
    res.status(403);
    throw new Error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚ መፍጠር አይችልም! ይህ የ Admin ብቻ ስልጣን ነው።");
  }

  const cleanEmail = email.trim();
  const existing = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (existing) {
    res.status(400);
    throw new Error("ይህ Email ቀድሞውኑ ተመዝግቧል!");
  }

  const newUser = await prisma.user.create({
    data: {
      name: name.trim(),
      phone: phone ? phone.trim() : null,
      email: cleanEmail,
      password: hashPassword(password),
      role: formattedRole,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  await invalidateScopes("users", "customers", "dashboard", "reports");

  res.status(201).json({
    message: `አዲስ ተጠቃሚ '${newUser.name}' (${formattedRole}) በተሳካ ሁኔታ ተመዝግቧል! ✅`,
    user: newUser,
  });
});

export default {
  getUsers,
  getUserById,
  createUser,
  updateUserRole,
  deleteUser,
};
