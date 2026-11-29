import { API_BASE, getAuthHeaders } from "./apiClient.js";

const requestAuth = async (path, options = {}) => {
  try {
    const res = await fetch(`${API_BASE}${path}`, options);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        error: true,
        message: "ከ Backend ጋር መገናኘት አልተቻለም! እባክዎ Backend መብራቱን እና Vite proxy መስራቱን ያረጋግጡ።",
      };
    }
    return await res.json();
  } catch (error) {
    console.error("Auth Request Error:", error);
    return {
      error: true,
      message: "የኔትወርክ ወይም የሰርቨር ስህተት! እባክዎ Backend መብራቱን ያረጋግጡ።",
    };
  }
};

const register = (userData) =>
  requestAuth("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });

const login = (credentials) =>
  requestAuth("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

const getProfile = () =>
  requestAuth("/profile", {
    method: "GET",
    headers: getAuthHeaders(),
  });

const changePassword = (passwords) =>
  requestAuth("/change-password", {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(passwords),
  });

const forgotPassword = (data) =>
  requestAuth("/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

const logout = () =>
  requestAuth("/logout", {
    method: "POST",
    headers: getAuthHeaders(),
  });

const authApi = {
  register,
  login,
  getProfile,
  changePassword,
  forgotPassword,
  logout,
};

export default authApi;
