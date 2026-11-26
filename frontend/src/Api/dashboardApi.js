import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getDashboardStats = async () => {
  const res = await fetch(`${API_BASE}/dashboard/stats`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const dashboardApi = {
  getDashboardStats,
};

export default dashboardApi;
