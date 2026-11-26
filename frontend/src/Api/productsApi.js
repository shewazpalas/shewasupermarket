import { API_BASE, getAuthHeaders } from "./apiClient.js";

// 1. Get all products (እቃዎችን በሙሉ ማምጣት)
const getProducts = async (query = "") => {
  const url = query ? `${API_BASE}/product?${query}` : `${API_BASE}/product`;
  const res = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

// 2. Get product by ID (እቃን በ ID ማግኘት)
const getProductById = async (id) => {
  const res = await fetch(`${API_BASE}/product/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

// 3. Get product by barcode (እቃን በባርኮድ ማግኘት)
const getProductByBarcode = async (barcode) => {
  const res = await fetch(`${API_BASE}/product/barcode/${encodeURIComponent(barcode)}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

// 4. Create product (አዲስ እቃ መመዝገብ)
const createProduct = async (productData) => {
  const res = await fetch(`${API_BASE}/product`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(productData),
  });
  return await res.json();
};

// 5. Update product (እቃን ማሻሻል)
const updateProduct = async (id, productData) => {
  const res = await fetch(`${API_BASE}/product/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(productData),
  });
  return await res.json();
};

// 6. Delete product (እቃን መሰረዝ)
const deleteProduct = async (id) => {
  const res = await fetch(`${API_BASE}/product/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const productsApi = {
  getProducts,
  getProductById,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
};

export default productsApi;
