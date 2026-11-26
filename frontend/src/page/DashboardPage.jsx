import { useState, useEffect } from "react";
import dashboardApi from "../Api/dashboardApi.js";
import salesApi from "../Api/salesApi.js";

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [salesSummary, setSalesSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    setLoading(true);
    const [statsRes, salesRes] = await Promise.all([
      dashboardApi.getDashboardStats(),
      salesApi.getSalesSummary(),
    ]);

    if (!statsRes?.error) {
      setStats(statsRes);
    }
    if (!salesRes?.error) {
      setSalesSummary(salesRes);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
        መረጃዎች እየተጫኑ ነው (Loading Dashboard Data)...
      </div>
    );
  }

  const statCards = [
    {
      title: "አጠቃላይ እቃዎች (Products)",
      value: stats?.totalProducts ?? 0,
      icon: "📦",
      bg: "#eff6ff",
      color: "#1d4ed8",
    },
    {
      title: "ያለቁ/የሚያልቁ እቃዎች (Low Stock)",
      value: stats?.lowStockProducts ?? 0,
      icon: "⚠️",
      bg: "#fef2f2",
      color: "#b91c1c",
    },
    {
      title: "ደንበኞች (Customers)",
      value: stats?.totalCustomers ?? 0,
      icon: "👥",
      bg: "#f0fdf4",
      color: "#15803d",
    },
    {
      title: "ጠቅላላ ትዕዛዞች (Orders)",
      value: stats?.totalOrders ?? 0,
      icon: "🧾",
      bg: "#faf5ff",
      color: "#7e22ce",
    },
    {
      title: "ጠቅላላ ገቢ (Total Revenue)",
      value: `${Number(stats?.totalRevenue || 0).toLocaleString()} ETB`,
      icon: "💰",
      bg: "#ecfdf5",
      color: "#047857",
    },
    {
      title: "የዛሬ ገቢ (Today's Sales)",
      value: `${Number(salesSummary?.todayRevenue || 0).toLocaleString()} ETB`,
      icon: "📅",
      bg: "#fffbeb",
      color: "#b45309",
    },
  ];

  return (
    <div style={{ padding: "20px" }}>
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "24px", color: "#0f172a", fontWeight: "700" }}>
            📊 የሸዋ ሱፐርማርኬት ዳሽቦርድ (Overview)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            አጠቃላይ የሽያጭ፣ የስቶክ እና የደንበኞች መረጃ ቅኝት
          </p>
        </div>
        <button
          onClick={loadDashboardData}
          style={{
            padding: "8px 16px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "14px",
          }}
        >
          🔄 Refresh
        </button>
      </div>

      {/* Stat Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          marginBottom: "28px",
        }}
      >
        {statCards.map((card, idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              border: `1px solid ${card.bg}`,
              borderLeft: `5px solid ${card.color}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "28px" }}>{card.icon}</span>
              <span style={{ fontSize: "22px", fontWeight: "700", color: card.color }}>
                {card.value}
              </span>
            </div>
            <div style={{ marginTop: "12px", fontSize: "14px", fontWeight: "600", color: "#475569" }}>
              {card.title}
            </div>
          </div>
        ))}
      </div>

      {/* Two Column Section: Recent Orders & Payment Methods */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "20px" }}>
        {/* Recent Orders */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", color: "#0f172a" }}>
            🛒 የቅርብ ጊዜ ትዕዛዞች (Recent Orders)
          </h3>
          {stats?.recentOrders?.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {stats.recentOrders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px",
                    backgroundColor: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: "600", color: "#1e293b", fontSize: "14px" }}>
                      Order #{order.id} - {order.user?.name || "Customer"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      {new Date(order.createdAt).toLocaleDateString()} {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: "700", color: "#10b981", fontSize: "14px" }}>
                      {Number(order.totalAmount).toLocaleString()} ETB
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        padding: "2px 8px",
                        borderRadius: "12px",
                        backgroundColor: order.status === "completed" ? "#dcfce7" : "#fef3c7",
                        color: order.status === "completed" ? "#15803d" : "#854d0e",
                        fontWeight: "600",
                      }}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#94a3b8", fontSize: "14px" }}>ምንም ትዕዛዝ አልተመዘገበም</p>
          )}
        </div>

        {/* Payment Methods Breakdown */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", color: "#0f172a" }}>
            💳 የክፍያ ዘዴዎች ክፍፍል (Payment Methods)
          </h3>
          {salesSummary?.paymentBreakdown?.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {salesSummary.paymentBreakdown.map((pm, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px",
                    backgroundColor: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "20px" }}>
                      {pm.paymentMethod?.toLowerCase() === "cash" ? "💵" : pm.paymentMethod?.toLowerCase().includes("telebirr") ? "📱" : "🏦"}
                    </span>
                    <div>
                      <div style={{ fontWeight: "600", color: "#1e293b", textTransform: "capitalize" }}>
                        {pm.paymentMethod || "Cash"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {pm._count?.id || 0} ግብይቶች (Transactions)
                      </div>
                    </div>
                  </div>
                  <div style={{ fontWeight: "700", color: "#2563eb", fontSize: "15px" }}>
                    {Number(pm._sum?.totalAmount || 0).toLocaleString()} ETB
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#94a3b8", fontSize: "14px" }}>የክፍያ መረጃ አልተገኘም</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

