import prisma from "../config/prisma.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { withCache, invalidateScopes } from "../config/redis.js";

// 1. Get all products (with optional search and category filter)
const getProducts = asyncHandler(async (req, res) => {
  const { search, categoryId } = req.query;
  const searchKey = (search || "").trim().toLowerCase() || "all";
  const catKey = categoryId || "all";
  const cacheKey = `products:list:${searchKey}:${catKey}`;

  const products = await withCache(res, cacheKey, 120, async () => {
    const where = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categoryId) {
      where.categoryId = parseInt(categoryId, 10);
    }

    return prisma.product.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: {
        id: "desc",
      },
    });
  });

  res.status(200).json(products);
});

// 2. Get single product by ID
const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await withCache(res, `products:id:${id}`, 300, async () => {
    const found = await prisma.product.findUnique({
      where: { id: parseInt(id, 10) },
      include: {
        category: true,
      },
    });

    if (!found) {
      res.status(404);
      throw new Error("እቃው አልተገኘም (Product not found)");
    }
    return found;
  });

  res.status(200).json(product);
});

// Helper: Generate a unique 12-digit standard in-store barcode (Starts with 200...)
const generateUniqueBarcode = async () => {
  let uniqueBarcode = "";
  let exists = true;
  while (exists) {
    const time = Date.now().toString().slice(-6); // 6 digits
    const rand = Math.floor(1000 + Math.random() * 9000); // 4 digits
    uniqueBarcode = `20${time}${rand}`; // 12 digits
    const found = await prisma.product.findUnique({
      where: { barcode: uniqueBarcode },
    });
    if (!found) exists = false;
  }
  return uniqueBarcode;
};

// 3. Create a new product
const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    price,
    stock = 0,
    barcode = null,
    imageUrl,
    image_url,
    categoryId,
    category_id,
  } = req.body;

  if (!name || price === undefined || price === null) {
    res.status(400);
    throw new Error("የእቃው ስም እና ዋጋ (Name and Price) ያስፈልጋል!");
  }

  // Auto-generate barcode if none provided or left empty
  let finalBarcode = barcode && typeof barcode === "string" ? barcode.trim() : null;
  if (!finalBarcode) {
    finalBarcode = await generateUniqueBarcode();
  } else {
    // Check if provided barcode already exists
    const existingProduct = await prisma.product.findUnique({
      where: { barcode: finalBarcode },
    });
    if (existingProduct) {
      res.status(400);
      throw new Error("ይህ ባርኮድ ቀድሞውኑ ተመዝግቧል (Barcode already exists)!");
    }
  }

  const catId = categoryId || category_id ? parseInt(categoryId || category_id, 10) : null;
  const finalImageUrl = imageUrl || image_url || null;

  const newProduct = await prisma.product.create({
    data: {
      name,
      price: parseFloat(price),
      stock: parseInt(stock, 10) || 0,
      barcode: finalBarcode,
      imageUrl: finalImageUrl,
      ...(catId ? { category: { connect: { id: catId } } } : {}),
    },
    include: {
      category: true,
    },
  });

  await invalidateScopes("products", "inventory", "dashboard", "reports");

  res.status(201).json(newProduct);
});

// 4. Update product by ID (PUT / PATCH)
const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    name,
    price,
    stock,
    barcode,
    imageUrl,
    image_url,
    categoryId,
    category_id,
  } = req.body;

  const productId = parseInt(id, 10);

  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!existingProduct) {
    res.status(404);
    throw new Error("እቃው አልተገኘም (Product not found)");
  }

  // Check barcode conflict if barcode is changing
  if (barcode && barcode !== existingProduct.barcode) {
    const barcodeExists = await prisma.product.findUnique({
      where: { barcode },
    });
    if (barcodeExists) {
      res.status(400);
      throw new Error("ይህ ባርኮድ በሌላ እቃ ላይ ተመዝግቧል (Barcode already in use)!");
    }
  }

  const catId =
    categoryId !== undefined || category_id !== undefined
      ? categoryId || category_id
        ? parseInt(categoryId || category_id, 10)
        : null
      : undefined;

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (price !== undefined) updateData.price = parseFloat(price);
  if (stock !== undefined) updateData.stock = parseInt(stock, 10);
  if (barcode !== undefined) updateData.barcode = barcode;
  if (imageUrl !== undefined || image_url !== undefined) {
    updateData.imageUrl = imageUrl || image_url;
  }
  if (catId !== undefined) {
    if (catId === null) {
      updateData.category = { disconnect: true }; 
    } else {
      updateData.category = { connect: { id: catId } };
    }
  }

  const updatedProduct = await prisma.product.update({
    where: { id: productId },
    data: updateData,
    include: {
      category: true,
    },
  });

  await invalidateScopes("products", "inventory", "dashboard", "reports");

  res.status(200).json(updatedProduct);
});

// 5. Delete product by ID
const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const productId = parseInt(id, 10);

  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!existingProduct) {
    res.status(404);
    throw new Error("እቃው አልተገኘም (Product not found)");
  }

  const deleted = await prisma.product.delete({
    where: { id: productId },
  });

  await invalidateScopes("products", "inventory", "dashboard", "reports");

  res.status(200).json({
    message: "እቃው በተሳካ ሁኔታ ተሰርዟል (Product deleted successfully)",
    deletedProduct: deleted,
  });
});

// 6. Get product by barcode (Scanner support for Supermarket POS - Redis cached)
const getProductByBarcode = asyncHandler(async (req, res) => {
  const { barcode } = req.params;

  const product = await withCache(res, `products:barcode:${barcode}`, 300, async () => {
    const found = await prisma.product.findUnique({
      where: { barcode },
      include: {
        category: true,
      },
    });

    if (!found) {
      res.status(404);
      throw new Error("ባርኮዱ አልተገኘም (Product with this barcode not found)");
    }

    return found;
  });

  res.status(200).json(product);
});

export default {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductByBarcode,
};
