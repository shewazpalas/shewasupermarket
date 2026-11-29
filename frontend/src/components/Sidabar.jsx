import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { hasPermission, getRoleMeta } from "../utils/permission.js";

const Sidabar = ({ user, onLogout, isOpen = false, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const role = (user?.role || "customer").toLowerCase();
  const roleMeta = getRoleMeta(role);

  useEffect(() => {
    onClose?.();
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Dynamic Navigation Items with Permission keys
  const navItems = [
    {
      path: "/",
      label: "📊 ዳሽቦርድ (Overview)",
      permission: "VIEW_DASHBOARD",
    },
    {
      path: "/pos",
      label: "🛒 POS ሽያጭ (Cashier)",
      permission: "USE_POS",
    },
    {
      path: "/products",
      label: role === "customer" ? "🛍️ እቃዎች መመልከቻ (Shop)" : "📦 እቃዎች (Products)",
      permission: "VIEW_PRODUCTS",
    },
    {
      path: "/orders",
      label: role === "customer" ? "🧾 የእኔ ትዕዛዞች (My Orders)" : "🧾 ትዕዛዞች (Orders)",
      permission: role === "customer" ? "VIEW_MY_ORDERS" : "VIEW_ALL_ORDERS",
    },
    {
      path: "/customers",
      label: "👥 ደንበኞች (Customers)",
      permission: "MANAGE_CUSTOMERS",
    },
    {
      path: "/inventory",
      label: "⚠️ ስቶክ (Inventory)",
      permission: "MANAGE_INVENTORY",
    },
    {
      path: "/reports",
      label: "📈 ሪፖርቶች (Reports)",
      permission: "VIEW_REPORTS",
    },
    {
      path: "/users",
      label: "👤 ሰራተኞች (Users)",
      permission: "MANAGE_USERS",
    },
    {
      path: "/settings",
      label: "⚙️ ቅንብሮች (Settings)",
      permission: "MANAGE_SETTINGS",
    },
  ];

  // Filter items visible strictly according to the role's permissions
  const visibleItems = navItems.filter((item) =>
    hasPermission(role, item.permission)
  );

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`app-sidebar ${isOpen ? "is-open" : ""}`}>
        {/* Brand Header */}
        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid #1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <span style={{ fontSize: "28px" }}>🏬</span>
            <div>
              <h1 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#ffffff", letterSpacing: "0.5px" }}>
                ሸዋ ሱፐርማርኬት
              </h1>
              <span style={{ fontSize: "11px", color: roleMeta.color, fontWeight: "600", textTransform: "uppercase" }}>
                {role === "customer" ? "Online Shopping" : "POS & Management"}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        {/* Navigation Links */}
        <nav style={{ padding: "16px 12px", flex: 1, display: "flex", flexDirection: "column", gap: "6px", overflowY: "auto" }}>
          {visibleItems.map((item) => {
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname === item.path || location.pathname.startsWith(item.path + "/");

            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  onClose?.();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: isActive ? "#2563eb" : "transparent",
                  color: isActive ? "#ffffff" : "#94a3b8",
                  fontSize: "14px",
                  fontWeight: isActive ? "700" : "500",
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = "#1e293b";
                  if (!isActive) e.currentTarget.style.color = "#f8fafc";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = "transparent";
                  if (!isActive) e.currentTarget.style.color = "#94a3b8";
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile & Logout */}
        <div style={{ padding: "16px 20px", borderTop: "1px solid #1e293b", backgroundColor: "#0b1120" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div>
              <div style={{ fontSize: "14px", fontWeight: "700", color: "#f8fafc" }}>
                {user?.name || "ተጠቃሚ"}
              </div>
              <div style={{ fontSize: "12px", color: roleMeta.color, fontWeight: "600", marginTop: "2px" }}>
                {roleMeta.icon} {roleMeta.label}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            style={{
              width: "100%",
              padding: "8px 12px",
              backgroundColor: "#ef4444",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              fontWeight: "600",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            🚪 Logout (ውጣ)
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidabar;

