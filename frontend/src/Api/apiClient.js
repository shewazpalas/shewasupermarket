// Backend Base URL: ከ .env (/api proxy በ dev፣ ወይም deployed Backend URL በ production)
const rawBase = import.meta.env.VITE_API_BASE_URL || "https://localhost:3443";
export const API_BASE = rawBase.replace(/\/+$/, "");

// Helper: Get JWT token and authorization headers
export const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// asyncHandler helper to avoid repetitive try-catch blocks and handle network errors
export const asyncHandler = (fn) => async (...args) => {
  try {
    const response = await fn(...args);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("API Request Error:", error);
    return { error: true, message: error.message || "የኔትወርክ ወይም የሰርቨር ስህተት ተፈጥሯል!" };
  }
};

export default {
  API_BASE,
  getAuthHeaders,
  asyncHandler,
};

