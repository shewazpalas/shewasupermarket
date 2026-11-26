import { useState, useEffect } from "react";
import settingApi from "../Api/settingApi.js";
import authApi from "../Api/authApi.js";
import { toast } from "../context/ToastContext.jsx";

const SettingsPage = () => {
  const [storeSettings, setStoreSettings] = useState({
    storeName: "",
    storeAddress: "",
    phone: "",
    email: "",
    currency: "ETB",
    taxRate: 15,
    receiptFooter: "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [savingStore, setSavingStore] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    const res = await settingApi.getStoreSettings();
    if (res && !res.error) {
      setStoreSettings(res);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    setSavingStore(true);
    const res = await settingApi.updateStoreSettings(storeSettings);
    setSavingStore(false);

    if (res?.settings) {
      toast.success("የሱፐርማርኬቱ መረጃዎች በተሳካ ሁኔታ ተቀምጠዋል!");
    } else {
      toast.error(res?.message || "ቅንብሮቹን ማስቀመጥ አልተቻለም!");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.warning("አዲሶቹ የይለፍ ቃሎች አይመሳሰሉም!");
      return;
    }

    setSavingPass(true);
    const res = await authApi.changePassword({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword,
    });
    setSavingPass(false);

    if (res?.message) {
      toast.success(res.message);
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } else {
      toast.error(res?.message || "የይለፍ ቃል መቀየር አልተቻለም!");
    }
  };

  if (loading) {
    return <div style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>እየተጫነ ነው...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      {/* Header */}
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
          ⚙️ የስርዓቱ እና የሱቁ ቅንብሮች (Settings)
        </h2>
        <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          የሱፐርማርኬቱ አድራሻ፣ ቫት (VAT)፣ የደረሰኝ ጽሁፍ እና የይለፍ ቃል ማስተካከያ
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px" }}>
        {/* Store Settings Form */}
        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "24px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", color: "#0f172a" }}>
            🏬 የሱፐርማርኬቱ መረጃ (Store Details & VAT)
          </h3>

          <form onSubmit={handleSaveStoreSettings} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የሱፐርማርኬቱ ስም (Store Name)
              </label>
              <input
                type="text"
                value={storeSettings.storeName}
                onChange={(e) => setStoreSettings({ ...storeSettings, storeName: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                አድራሻ (Address)
              </label>
              <input
                type="text"
                value={storeSettings.storeAddress}
                onChange={(e) => setStoreSettings({ ...storeSettings, storeAddress: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ስልክ ቁጥር
                </label>
                <input
                  type="text"
                  value={storeSettings.phone}
                  onChange={(e) => setStoreSettings({ ...storeSettings, phone: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  የገንዘብ አይነት (Currency)
                </label>
                <input
                  type="text"
                  value={storeSettings.currency}
                  onChange={(e) => setStoreSettings({ ...storeSettings, currency: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ኢሜይል
                </label>
                <input
                  type="email"
                  value={storeSettings.email}
                  onChange={(e) => setStoreSettings({ ...storeSettings, email: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ታክስ / ቫት (VAT %)
                </label>
                <input
                  type="number"
                  value={storeSettings.taxRate}
                  onChange={(e) => setStoreSettings({ ...storeSettings, taxRate: Number(e.target.value) })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የደረሰኝ ግርጌ መልዕክት (Receipt Footer Message)
              </label>
              <textarea
                rows="3"
                value={storeSettings.receiptFooter}
                onChange={(e) => setStoreSettings({ ...storeSettings, receiptFooter: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <button
              type="submit"
              disabled={savingStore}
              style={{
                padding: "10px 18px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
                marginTop: "6px",
              }}
            >
              {savingStore ? "እየተቀመጠ ነው..." : "💾 የሱቅ መረጃዎችን መዝግብ (Save Store Settings)"}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "24px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            height: "fit-content",
          }}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", color: "#0f172a" }}>
            🔒 የይለፍ ቃል መቀየሪያ (Change Password)
          </h3>

          <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የአሁኑ የይለፍ ቃል (Current Password)
              </label>
              <input
                type="password"
                required
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                አዲሱ የይለፍ ቃል (New Password)
              </label>
              <input
                type="password"
                required
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                አዲሱን የይለፍ ቃል ያረጋግጡ (Confirm New Password)
              </label>
              <input
                type="password"
                required
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>

            <button
              type="submit"
              disabled={savingPass}
              style={{
                padding: "10px 18px",
                backgroundColor: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
                marginTop: "6px",
              }}
            >
              {savingPass ? "እየተቀየረ ነው..." : "🔑 የይለፍ ቃል ቀይር (Update Password)"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

