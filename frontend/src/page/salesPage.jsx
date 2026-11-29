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
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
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

      <div className="grid-stats">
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

