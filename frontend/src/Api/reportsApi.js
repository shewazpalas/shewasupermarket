import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getSalesReport = async (query = "") => {
  const url = query ? `${API_BASE}/reports/sales?${query}` : `${API_BASE}/reports/sales`;
  const res = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const getInventoryReport = async () => {
  const res = await fetch(`${API_BASE}/reports/inventory`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const getTopSellingReport = async (limit = 10) => {
  const res = await fetch(`${API_BASE}/reports/top-products?limit=${limit}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const getCustomerReport = async () => {
  const res = await fetch(`${API_BASE}/reports/customers`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const reportsApi = {
  getSalesReport,
  getInventoryReport,
  getTopSellingReport,
  getCustomerReport,
};

export default reportsApi;
