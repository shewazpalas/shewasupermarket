import jwt from "jsonwebtoken";
import { isTokenBlacklisted } from "../config/redis.js";

const JWT_SECRET = process.env.JWT_SECRET || "shewa_supermarket_secret_key_2026";

/**
 * verifyToken (verifyJWT)
 * Checks for Bearer JWT token in Authorization header, verifies it,
 * ensures it wasn't logged out (Redis blacklist), and attaches req.user.
 */
export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "ያልተፈቀደ መዳረሻ! እባክዎ መጀመሪያ ይግቡ (Authorization token required).",
    });
  }

  const token = authHeader.split(" ")[1];

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: "ትክክለኛ ያልሆነ ወይም ጊዜው ያለፈበት Token!",
      });
    }

    if (await isTokenBlacklisted(token)) {
      return res.status(401).json({
        message: "ከሲስተም ስለወጡ ይህ Token አያገለግልም! እባክዎ እንደገና ይግቡ (Session logged out).",
      });
    }

    req.user = decoded;
    next();
  });
};

/**
 * requireRole
 * Middleware factory that restricts route access to specified roles.
 * Example: requireRole("admin", "manager")
 */
export const requireRole = (...allowedRoles) => {
  const normalized = allowedRoles.map((r) => r.toLowerCase());

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        message: "የተጠቃሚ መረጃ አልተገኘም! እባክዎ እንደገና ይግቡ።",
      });
    }

    const userRole = (req.user.role || "").toLowerCase();

    if (!normalized.includes(userRole)) {
      return res.status(403).json({
        message: `ይህን እርምጃ ለመፈፀም ፈቃድ የለዎትም (Access Denied: Requires ${allowedRoles.join(" or ")})!`,
      });
    }

    next();
  };
};

export default {
  verifyToken,
  requireRole,
};

