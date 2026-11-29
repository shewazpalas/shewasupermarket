import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button.jsx";
import authApi from "../Api/authApi.js";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("አዲሶቹ የይለፍ ቃሎች አይመሳሰሉም!");
      return;
    }

    if (newPassword.length < 6) {
      setError("የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት!");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email, newPassword });

      if (res?.message && !res.error && !res.stack) {
        setSuccess(res.message);
        setEmail("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setError(res?.message || "የይለፍ ቃል መቀየር አልተቻለም!");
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
        onSubmit={handleReset}
        style={{
          width: "100%",
          maxWidth: "400px",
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
          <h2 style={{ margin: "0 0 6px 0", color: "#1e293b", fontSize: "22px" }}>
            የይለፍ ቃል መቀየሪያ
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
            የተመዘገቡበትን Email እና አዲስ የይለፍ ቃል ያስገቡ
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

        {success && (
          <div
            style={{
              padding: "12px",
              backgroundColor: "#ecfdf5",
              color: "#065f46",
              borderRadius: "8px",
              fontSize: "13px",
              textAlign: "center",
              border: "1px solid #a7f3d0",
            }}
          >
            ✅ {success}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            የተመዘገቡበት Email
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
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            አዲስ የይለፍ ቃል (New Password)
          </label>
          <input
            type="password"
            placeholder="ቢያንስ 6 ፊደላት/ቁጥሮች"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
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
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
            አዲሱን የይለፍ ቃል ያረጋግጡ
          </label>
          <input
            type="password"
            placeholder="አዲሱን የይለፍ ቃል በድጋሚ"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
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
          {loading ? "በመቀየር ላይ..." : "የይለፍ ቃል ቀይር (Reset Password)"}
        </Button>

        <div style={{ textAlign: "center", fontSize: "14px", marginTop: "4px" }}>
          <Link
            to="/login"
            style={{ color: "#2563eb", fontWeight: "600", textDecoration: "none" }}
          >
            ⬅️ ወደ መግቢያ ገጽ ተመለስ (Back to Login)
          </Link>
        </div>
      </form>
    </div>
  );
};

export default ForgotPassword;

