import "dotenv/config";
import fs from "node:fs";
import https from "node:https";
import express from "express";
import cors from "cors";
import { initDB } from "./db.js";
import { connectRedis, isRedisConnected, closeRedis } from "./config/redis.js";

// Routes Import
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import settingRoutes from "./routes/settingRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import salesRoutes from "./routes/salesRouts.js";
import userRoutes from "./routes/userRoutes.js";

// Error Middlewares
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const isProd = process.env.NODE_ENV === "production";
const PORT = process.env.PORT || 3000;

// Trust reverse proxy headers (Render, Railway, Nginx, Cloudflare)
app.set("trust proxy", 1);

// Security Headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  if (req.secure || req.headers["x-forwarded-proto"] === "https") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// CORS Configuration (restricts to CORS_ORIGIN in production if specified)
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());

// Initialize Database Tables and Connect Redis Cache
initDB();
connectRedis();

// --- API ROUTES ---
app.use("/", authRoutes);                 // POST /register, POST /login, POST /change-password
app.use("/auth", authRoutes);             // POST /auth/register, POST /auth/login
app.use("/product", productRoutes);       // GET, POST, PUT, DELETE /product
app.use("/customers", customerRoutes);   // GET, POST, PUT, DELETE /customers
app.use("/orders", orderRoutes);          // POST /orders (POS checkout), GET /orders
app.use("/reports", reportRoutes);        // GET /reports/sales, /reports/inventory, /reports/top-products
app.use("/settings", settingRoutes);      // GET, PUT /settings/store, PUT /settings/user
app.use("/dashboard", dashboardRoutes);   // GET /dashboard/stats
app.use("/inventory", inventoryRoutes);   // GET /inventory/low-stock, POST /inventory/adjust
app.use("/sales", salesRoutes);           // GET /sales/summary
app.use("/users", userRoutes);            // GET, PUT, DELETE /users

// Root & Health Check
const healthHandler = (req, res) => {
  const isHttps = Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
  res.json({
    status: "ok",
    message: "Shewa Supermarket Backend API is running smoothly!",
    environment: isProd ? "production" : "development",
    protocol: isHttps ? "https" : "http",
    tls: isHttps,
    redis: isRedisConnected() ? "connected" : "disconnected",
  });
};

app.get("/", healthHandler);
app.get("/health", healthHandler);

// Custom Error Middlewares
app.use(notFound);
app.use(errorHandler);

const keyPath = process.env.TLS_KEY_PATH || "./certs/server.key";
const certPath = process.env.TLS_CERT_PATH || "./certs/server.crt";
const useLocalHttps =
  !isProd &&
  (process.env.USE_HTTPS || "true").toLowerCase() !== "false" &&
  fs.existsSync(keyPath) &&
  fs.existsSync(certPath);

let server;
if (useLocalHttps) {
  const TLS_PORT = process.env.TLS_PORT || 3443;
  const tlsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
    minVersion: "TLSv1.2",
  };
  server = https.createServer(tlsOptions, app).listen(TLS_PORT, () => {
    console.log(`🔐 HTTPS Server running on https://localhost:${TLS_PORT}`);
  });
} else {
  // Cloud PaaS (Render/Railway/Fly.io) & Nginx handle TLS upstream and expect HTTP on PORT
  server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server running on http://0.0.0.0:${PORT} (${isProd ? "production" : "development"})`);
  });
}

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${err.port} ቀድሞውኑ ተይዟል! አሮጌውን ለመዝጋት: fuser -k ${err.port}/tcp`);
    process.exit(1);
  }
  throw err;
});

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;

  const forceTimer = setTimeout(() => {
    if (signal === "SIGUSR2") process.kill(process.pid, "SIGUSR2");
    else process.exit(0);
  }, 1000);
  forceTimer.unref();

  // Immediately close keep-alive sockets so nodemon/restarts never hit EADDRINUSE
  if (typeof server.closeAllConnections === "function") {
    server.closeAllConnections();
  }
  await closeRedis().catch(() => {});

  server.close(() => {
    clearTimeout(forceTimer);
    if (signal === "SIGUSR2") {
      process.kill(process.pid, "SIGUSR2");
    } else {
      process.exit(0);
    }
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGUSR2", () => shutdown("SIGUSR2"));
