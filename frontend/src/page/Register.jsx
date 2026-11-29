import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Button from "../components/Button.jsx";
import authApi from "../Api/authApi.js";
import { toast } from "../context/ToastContext.jsx";

const Register = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Call backend API via authApi service
      const res = await authApi.register({ name, phone, email, password });

      if (res?.user || res?.token) {
        if (res.token) {
          localStorage.setItem("token", res.token);
        }
        toast.success("በተሳካ ሁኔታ ተመዝግቧል! አሁን መግባት ይችላሉ። ✅");
        navigate("/login");
      } else {
        const err = res?.message || "ምዝገባው አልተሳካም! እባክዎ እንደገና ይሞክሩ።";
        setError(err);
        toast.error(err);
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
        onSubmit={handleRegister}
        style={{
          width: "100%",
          maxWidth: "380px",
          padding: "32px",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2 style={{ margin: "0 0 6px 0", color: "#1e293b", fontSize: "24px" }}>
            Shewa Supermarket
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            አዲስ አካውንት ይፍጠሩ (Register)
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

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            ሙሉ ስም (Full Name)
          </label>
          <input
            type="text"
            placeholder="አበበ በቀለ"
            value={name}
            onChange={(e) => setName(e.target.value)}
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

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            ስልክ ቁጥር (Phone Number)
          </label>
          <input
            type="text"
            placeholder="0911223344"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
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

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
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

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            Password (የይለፍ ቃል)
          </label>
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
          {loading ? "በመመዝገብ ላይ..." : "Register (ተመዝገብ)"}
        </Button>

        <div style={{ textAlign: "center", fontSize: "14px", color: "#64748b" }}>
          ቀድሞውኑ አካውንት አለዎት?{" "}
          <Link
            to="/login"
            style={{ color: "#2563eb", fontWeight: "600", textDecoration: "none" }}
          >
            ይግቡ (Login)
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Register;
