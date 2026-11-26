// Backend Base URL: ከ .env ወይም በቀጥታ ከዚህ መቀየር ትችላለህ
export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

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

