import { API_BASE, getAuthHeaders } from "./apiClient.js";

const getUsers = async (query = "") => {
  const url = query ? `${API_BASE}/users?${query}` : `${API_BASE}/users`;
  const res = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const getUserById = async (id) => {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const updateUserRole = async (id, role) => {
  const res = await fetch(`${API_BASE}/users/${id}/role`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ role }),
  });
  return await res.json();
};

const deleteUser = async (id) => {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return await res.json();
};

const userApi = {
  getUsers,
  getUserById,
  updateUserRole,
  deleteUser,
};

export default userApi;
