import { useState, useEffect } from "react";
import reportsApi from "../Api/reportsApi.js";

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState("sales"); // sales, inventory, top, customers
  const [loading, setLoading] = useState(false);

  // 1. Sales Report States
  const [salesData, setSalesData] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");

  // 2. Inventory Report States
  const [inventoryData, setInventoryData] = useState(null);

  // 3. Top Products States
  const [topProducts, setTopProducts] = useState([]);

  // 4. Customers Report States
  const [customerReports, setCustomerReports] = useState([]);

  const loadSalesReport = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    if (paymentMethod) params.append("paymentMethod", paymentMethod);

    const res = await reportsApi.getSalesReport(params.toString());
    if (!res?.error) {
      setSalesData(res);
    }
    setLoading(false);
  };

  const loadInventoryReport = async () => {
    setLoading(true);
    const res = await reportsApi.getInventoryReport();
    if (!res?.error) {
      setInventoryData(res);
    }
    setLoading(false);
  };

  const loadTopProducts = async () => {
    setLoading(true);
    const res = await reportsApi.getTopSellingReport(10);
    if (Array.isArray(res)) {
      setTopProducts(res);
    }
    setLoading(false);
  };

  const loadCustomerReport = async () => {
    setLoading(true);
    const res = await reportsApi.getCustomerReport();
    if (Array.isArray(res)) {
      setCustomerReports(res);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === "sales") loadSalesReport();
    if (activeTab === "inventory") loadInventoryReport();
    if (activeTab === "top") loadTopProducts();
    if (activeTab === "customers") loadCustomerReport();
  }, [activeTab]);

  return (
    <div style={{ padding: "20px" }}>
      {/* Header */}
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
          📈 አጠቃላይ ሪፖርቶችና ትንተናዎች (Supermarket Reports)
        </h2>
        <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          የሽያጭ፣ የስቶክ ዋጋ፣ የከፍተኛ ተሸላሚ እቃዎች እና የደንበኞች ዝርዝር ሪፖርት
        </p>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: "flex", gap: "10px", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px", marginBottom: "20px" }}>
        {[
          { id: "sales", label: "💰 የሽያጭ ሪፖርት (Sales)" },
          { id: "inventory", label: "📦 የስቶክ ዋጋ ሪፖርት (Inventory)" },
          { id: "top", label: "🏆 ምርጥ ተሸላሚ እቃዎች (Top Selling)" },
          { id: "customers", label: "👥 የደንበኞች እንቅስቃሴ (Customers)" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: activeTab === tab.id ? "2px solid #2563eb" : "1px solid #cbd5e1",
              backgroundColor: activeTab === tab.id ? "#eff6ff" : "#ffffff",
              color: activeTab === tab.id ? "#1d4ed8" : "#475569",
              fontWeight: "600",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SALES REPORT */}
      {activeTab === "sales" && (
        <div>
          {/* Filters */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              backgroundColor: "#ffffff",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "20px",
              alignItems: "flex-end",
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                ከቀን (Start Date)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                እስከ ቀን (End Date)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የክፍያ ዘዴ
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
              >
                <option value="">ሁሉም (All)</option>
                <option value="cash">Cash</option>
                <option value="telebirr">Telebirr</option>
                <option value="cbe">CBE Birr</option>
              </select>
            </div>
            <button
              onClick={loadSalesReport}
              style={{
                padding: "9px 18px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              ሪፖርት አውጣ (Filter)
            </button>
          </div>

          {/* Sales Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "20px" }}>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>ጠቅላላ የሽያጭ ገቢ</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#10b981", marginTop: "4px" }}>
                {Number(salesData?.totalRevenue || 0).toLocaleString()} ETB
              </div>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>የተከናወኑ ሽያጮች</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#2563eb", marginTop: "4px" }}>
                {salesData?.totalOrders ?? 0}
              </div>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>አማካይ የትዕዛዝ ዋጋ</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#7c3aed", marginTop: "4px" }}>
                {salesData?.averageOrderValue ?? 0} ETB
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY REPORT */}
      {activeTab === "inventory" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "20px" }}>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>የስቶክ ጠቅላላ ግምት ዋጋ</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#10b981", marginTop: "4px" }}>
                {Number(inventoryData?.totalInventoryValue || 0).toLocaleString()} ETB
              </div>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>ጠቅላላ የዕቃ ብዛት (Units)</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#2563eb", marginTop: "4px" }}>
                {inventoryData?.totalStockUnits ?? 0} pcs
              </div>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>ያለቁ እቃዎች (Out of Stock)</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#dc2626", marginTop: "4px" }}>
                {inventoryData?.outOfStockCount ?? 0}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TOP SELLING */}
      {activeTab === "top" && (
        <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ደረጃ</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>የእቃ ስም</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>የተሸጠ ብዛት</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>ጠቅላላ የተገኘ ገቢ</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", fontWeight: "700", color: "#2563eb" }}>#{idx + 1}</td>
                  <td style={{ padding: "12px 16px", fontWeight: "600" }}>{item.product?.name || `Product ID ${item.product?.id}`}</td>
                  <td style={{ padding: "12px 16px" }}>{item.totalSold} pcs</td>
                  <td style={{ padding: "12px 16px", fontWeight: "700", color: "#10b981", textAlign: "right" }}>
                    {Number(item.totalRevenue).toLocaleString()} ETB
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: CUSTOMERS REPORT */}
      {activeTab === "customers" && (
        <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ደንበኛ</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ስልክ/ኢሜይል</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ጠቅላላ ትዕዛዞች</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>ጠቅላላ ያወጡት ብር</th>
              </tr>
            </thead>
            <tbody>
              {customerReports.map((c) => (
                <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", fontWeight: "600" }}>{c.name}</td>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>{c.phone || c.email}</td>
                  <td style={{ padding: "12px 16px" }}>{c.totalOrders} ግዢዎች</td>
                  <td style={{ padding: "12px 16px", fontWeight: "700", color: "#10b981", textAlign: "right" }}>
                    {Number(c.totalSpent).toLocaleString()} ETB
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
