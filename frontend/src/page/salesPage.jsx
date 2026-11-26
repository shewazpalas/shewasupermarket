import { useState, useEffect } from "react";
import salesApi from "../Api/salesApi.js";

const SalesPage = () => {
  const [salesSummary, setSalesSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSales = async () => {
    setLoading(true);
    const res = await salesApi.getSalesSummary();
    if (!res?.error) {
      setSalesSummary(res);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSales();
  }, []);

  if (loading) {
    return <div style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>የሽያጭ መረጃ እየተጫነ ነው...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            💰 የሽያጭ ማጠቃለያ (Sales Summary)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            የዕለቱ ጠቅላላ ገቢ፣ የትዕዛዝ ብዛት እና የክፍያ ዘዴዎች
          </p>
        </div>
        <button
          onClick={loadSales}
          style={{
            padding: "8px 16px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "600",
          }}
        >
          🔄 Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
        <div style={{ backgroundColor: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: "600" }}>የዛሬ ጠቅላላ ገቢ</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#10b981", marginTop: "4px" }}>
            {Number(salesSummary?.todayRevenue || 0).toLocaleString()} ETB
          </div>
        </div>
        <div style={{ backgroundColor: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: "600" }}>የዛሬ ጠቅላላ ትዕዛዞች</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#2563eb", marginTop: "4px" }}>
            {salesSummary?.todayOrderCount || 0}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesPage;

