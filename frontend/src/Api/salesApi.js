import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getSalesSummary = async () => {
  const res = await fetch(`${API_BASE}/sales/summary`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const salesApi = {
  getSalesSummary,
};

export default salesApi;
