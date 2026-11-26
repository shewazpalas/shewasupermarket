import "dotenv/config";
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
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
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

// Root Health Check
app.get("/", (req, res) => {
  res.json({
    message: "Shewa Supermarket Backend API is running smoothly!",
    redis: isRedisConnected() ? "connected" : "disconnected",
  });
});

// Custom Error Middlewares
app.use(notFound);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

const shutdown = async () => {
  await closeRedis();
  server.close(() => process.exit(0));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
