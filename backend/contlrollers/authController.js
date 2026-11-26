import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { hashPassword, comparePassword } from "../utils/passwordUtils.js";
import { blacklistToken, invalidateScopes } from "../config/redis.js";

const JWT_SECRET = process.env.JWT_SECRET || "shewa_supermarket_secret_key_2026";

// 1. Register User (ደንበኛ ወይም ሰራተኛ መመዝገቢያ)
const register = asyncHandler(async (req, res) => {
  const { name, phone, email, password, role = "customer" } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email እና Password ያስፈልጋል!");
  }

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    res.status(400);
    throw new Error("ይህ Email ቀድሞውኑ ተመዝግቧል!");
  }

  // Encrypt password before storing in DB
  const hashedPassword = hashPassword(password);

  const newUser = await prisma.user.create({
    data: {
      name,
      phone,
      email,
      password: hashedPassword,
      role,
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

  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  await invalidateScopes("customers", "users", "dashboard", "reports");

  res.status(201).json({
    message: "ተጠቃሚው በተሳካ ሁኔታ ተመዝግቧል!",
    token,
    user: newUser,
  });
});

// 2. Login User (ወደ ሲስተሙ መግቢያ)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email እና Password ያስፈልጋል!");
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !comparePassword(password, user.password)) {
    res.status(401);
    throw new Error("የተሳሳተ Email ወይም Password!");
  }

  // Auto-upgrade legacy plain text passwords to secure hashed format
  if (!user.password.includes(":") || user.password.length <= 32) {
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashPassword(password) },
    });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.status(200).json({
    message: "በተሳካ ሁኔታ ገብተዋል!",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
});

// 3. Get Current User Profile (የገባው ተጠቃሚ መረጃ)
const getProfile = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("ያልተፈቀደ መዳረሻ (Token አልተገኘም)!");
  }

  const token = authHeader.split(" ")[1];
  const decoded = jwt.verify(token, JWT_SECRET);

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    res.status(404);
    throw new Error("ተጠቃሚው አልተገኘም!");
  }

  res.status(200).json(user);
});

// 4. Change Password (የይለፍ ቃል መቀየሪያ)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("እባክዎ መጀመሪያ ይግቡ!");
  }

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("የአሁኑ እና አዲሱ የይለፍ ቃል ያስፈልጋል!");
  }

  const token = authHeader.split(" ")[1];
  const decoded = jwt.verify(token, JWT_SECRET);

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
  });

  if (!user || !comparePassword(currentPassword, user.password)) {
    res.status(400);
    throw new Error("የአሁኑ የይለፍ ቃል የተሳሳተ ነው!");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashPassword(newPassword) },
  });

  res.status(200).json({ message: "የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀይሯል!" });
});

// 5. Logout User (ከሲስተሙ መውጫ - Redis Token Blacklist)
const logout = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const nowSeconds = Math.floor(Date.now() / 1000);
      const ttl = decoded?.exp ? Math.max(1, decoded.exp - nowSeconds) : 7 * 24 * 60 * 60;
      await blacklistToken(token, ttl);
    } catch {
      // Ignore already expired/invalid tokens on logout
    }
  }
  res.status(200).json({ message: "በተሳካ ሁኔታ ወጥተዋል (Logout successful)!" });
});

// 6. Forgot / Reset Password (የይለፍ ቃል ሲረሳ መቀየሪያ)
const forgotPassword = asyncHandler(async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    res.status(400);
    throw new Error("Email እና አዲሱ የይለፍ ቃል ያስፈልጋል!");
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error("የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት!");
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    res.status(404);
    throw new Error("በዚህ Email የተመዘገበ አካውንት አልተገኘም!");
  }

  // Encrypt the new password
  const hashedPassword = hashPassword(newPassword);

  await prisma.user.update({
    where: { email },
    data: { password: hashedPassword },
  });

  res.status(200).json({
    message: "የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀይሯል! አሁን በአዲሱ የይለፍ ቃልዎ መግባት ይችላሉ።",
  });
});

export default {
  register,
  login,
  getProfile,
  changePassword,
  forgotPassword,
  logout,
};
