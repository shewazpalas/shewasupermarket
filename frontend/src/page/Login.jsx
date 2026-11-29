import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Button from "../components/Button.jsx";
import authApi from "../Api/authApi.js";
import { toast } from "../context/ToastContext.jsx";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Call backend API via authApi service
      const res = await authApi.login({ email, password });

      if (res?.token) {
        localStorage.setItem("token", res.token);
        if (res.user) {
          localStorage.setItem("user", JSON.stringify(res.user));
        }

        toast.success(`እንኳን በደህና መጡ ${res.user?.name || ""}! ✅`);

        // Role-based redirect
        const role = (res.user?.role || "customer").toLowerCase();
        if (role === "cashier") {
          navigate("/pos");
        } else if (role === "customer") {
          navigate("/products");
        } else {
          navigate("/");
        }
      } else {
        const errMsg = res?.message || "የተሳሳተ Email ወይም Password!";
        setError(errMsg);
        toast.error(errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f8fafc",
        padding: "20px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <form
        onSubmit={handleLogin}
        style={{
          width: "100%",
          maxWidth: "380px",
          padding: "32px",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2 style={{ margin: "0 0 6px 0", color: "#1e293b", fontSize: "24px" }}>
            Shewa Supermarket
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            ወደ አካውንትዎ ይግቡ (Login)
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: "10px",
              backgroundColor: "#fee2e2",
              color: "#dc2626",
              borderRadius: "8px",
              fontSize: "13px",
              textAlign: "center",
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            Email (ኢሜይል)
          </label>
          <input
            type="email"
            placeholder="example@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
              outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
              Password (የይለፍ ቃል)
            </label>
            <Link
              to="/forgot-password"
              style={{ fontSize: "12px", color: "#2563eb", fontWeight: "600", textDecoration: "none" }}
            >
              የይለፍ ቃል ረሱ?
            </Link>
          </div>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
              outline: "none",
            }}
          />
        </div>

        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? "በመግባት ላይ..." : "Login (ግባ)"}
        </Button>

        <div style={{ textAlign: "center", fontSize: "14px", color: "#64748b" }}>
          አካውንት የለዎትም?{" "}
          <Link
            to="/register"
            style={{ color: "#2563eb", fontWeight: "600", textDecoration: "none" }}
          >
            ይመዝገቡ (Register)
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
