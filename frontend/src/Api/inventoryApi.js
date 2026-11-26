import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getLowStock = async (threshold = 5) => {
  const res = await fetch(`${API_BASE}/inventory/low-stock?threshold=${threshold}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const adjustStock = async (adjustData) => {
  const res = await fetch(`${API_BASE}/inventory/adjust`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(adjustData),
  });
  return await res.json();
};

const inventoryApi = {
  getLowStock,
  adjustStock,
};

export default inventoryApi;
