import jwt from "jsonwebtoken";
import { isTokenBlacklisted } from "../config/redis.js";

const JWT_SECRET = process.env.JWT_SECRET || "shewa_supermarket_secret_key_2026";

// Protect routes middleware
const verifyJWT = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "ያልተፈቀደ መዳረሻ! እባክዎ መጀመሪያ ይግቡ (Token ያስፈልጋል)።" });
  }

  const token = authHeader.split(" ")[1];

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "ትክክለኛ ያልሆነ ወይም ጊዜው ያለፈበት Token!" });
    }
    if (await isTokenBlacklisted(token)) {
      return res.status(401).json({ message: "ከሲስተም ስለወጡ ይህ Token አያገለግልም! እባክዎ እንደገና ይግቡ።" });
    }
    req.user = decoded;
    next();
  });
};

export default verifyJWT;
