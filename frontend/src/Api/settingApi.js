import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getStoreSettings = async () => {
  const res = await fetch(`${API_BASE}/settings/store`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const updateStoreSettings = async (settingsData) => {
  const res = await fetch(`${API_BASE}/settings/store`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(settingsData),
  });
  return await res.json();
};

const updateUserSettings = async (userData) => {
  const res = await fetch(`${API_BASE}/settings/user`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  return await res.json();
};

const settingApi = {
  getStoreSettings,
  updateStoreSettings,
  updateUserSettings,
};

export default settingApi;
