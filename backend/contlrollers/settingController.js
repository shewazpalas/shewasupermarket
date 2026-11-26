import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache, setCache, invalidateScopes } from "../config/redis.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const settingsFilePath = path.join(__dirname, "../config/storeSettings.json");

// Helper to read store settings from JSON file
const readSettings = () => {
  try {
    if (fs.existsSync(settingsFilePath)) {
      const data = fs.readFileSync(settingsFilePath, "utf8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading settings file:", err);
  }
  return {
    storeName: "Shewa Supermarket",
    storeAddress: "Addis Ababa, Ethiopia",
    phone: "+251 91 123 4567",
    email: "info@shewasupermarket.com",
    currency: "ETB",
    taxRate: 15,
    receiptFooter: "ሸዋ ሱፐርማርኬትን ስለመረጡ እናመሰግናለን! Thank you for shopping with us!",
  };
};

// 1. Get Supermarket Store Settings (የሱፐርማርኬቱ አጠቃላይ ቅንብሮች)
const getStoreSettings = asyncHandler(async (req, res) => {
  const settings = await withCache(res, "settings:store", 600, async () => readSettings());
  res.status(200).json(settings);
});

// 2. Update Supermarket Store Settings (የሱፐርማርኬት ስም፣ አድራሻ፣ ቫት እና ደረሰኝ ማሻሻያ)
const updateStoreSettings = asyncHandler(async (req, res) => {
  const currentSettings = readSettings();
  const newSettings = {
    ...currentSettings,
    ...req.body,
  };

  fs.writeFileSync(settingsFilePath, JSON.stringify(newSettings, null, 2), "utf8");
  await setCache("settings:store", newSettings, 600);

  res.status(200).json({
    message: "የሱፐርማርኬቱ ቅንብሮች በተሳካ ሁኔታ ተሻሽለዋል!",
    settings: newSettings,
  });
});

// 3. Update User Profile Settings (የግል መረጃ ማሻሻያ)
const updateUserSettings = asyncHandler(async (req, res) => {
  const { userId, name, phone, email } = req.body;

  if (!userId) {
    res.status(400);
    throw new Error("User ID ያስፈልጋል!");
  }

  const updatedUser = await prisma.user.update({
    where: { id: parseInt(userId, 10) },
    data: {
      ...(name && { name }),
      ...(phone && { phone }),
      ...(email && { email }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  await invalidateScopes("users", "customers", "orders");

  res.status(200).json({
    message: "የተጠቃሚ መረጃ በተሳካ ሁኔታ ተሻሽሏል!",
    user: updatedUser,
  });
});

export default {
  getStoreSettings,
  updateStoreSettings,
  updateUserSettings,
};
