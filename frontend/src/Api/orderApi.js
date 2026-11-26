import { API_BASE, getAuthHeaders } from "./apiClient.js";

const createOrder = async (orderData) => {
  const res = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(orderData),
  });
  return await res.json();
};

const getOrders = async (query = "") => {
  const url = query ? `${API_BASE}/orders?${query}` : `${API_BASE}/orders`;
  const res = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const getOrderById = async (id) => {
  const res = await fetch(`${API_BASE}/orders/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const updateOrderStatus = async (id, status) => {
  const res = await fetch(`${API_BASE}/orders/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status }),
  });
  return await res.json();
};

const orderApi = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
};

export default orderApi;
