import { API_BASE, getAuthHeaders } from "./apiClient.js";

const register = async (userData) => {
  const res = await fetch(`${API_BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
  return await res.json();
};

const login = async (credentials) => {
  const res = await fetch(`${API_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  return await res.json();
};

const getProfile = async () => {
  const res = await fetch(`${API_BASE}/profile`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const changePassword = async (passwords) => {
  const res = await fetch(`${API_BASE}/change-password`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(passwords),
  });
  return await res.json();
};

const forgotPassword = async (data) => {
  const res = await fetch(`${API_BASE}/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return await res.json();
};

const logout = async () => {
  const res = await fetch(`${API_BASE}/logout`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const authApi = {
  register,
  login,
  getProfile,
  changePassword,
  forgotPassword,
  logout,
};

export default authApi;
