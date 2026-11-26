import { getRoleMeta } from "../utils/permission.js";

const Navbar = ({ user, onLogout }) => {
  const role = (user?.role || "customer").toLowerCase();
  const roleMeta = getRoleMeta(role);

  const getWelcomeText = () => {
    if (role === "customer") return "🛍️ እንኳን ወደ ሸዋ ሱፐርማርኬት የሸቀጦች መገበያያ በደህና መጡ!";
    if (role === "cashier") return "🛒 የPOS ሽያጭና ገንዘብ መቀበያ መስኮት (Shewa POS Cashier)";
    if (role === "manager") return "👔 የሸዋ ሱፐርማርኬት አስተዳደርና ክትትል (Manager Portal)";
    return "👑 የሸዋ ሱፐርማርኬት ዋና መቆጣጠሪያ ዳሽቦርድ (Admin Dashboard)";
  };

  return (
    <header
      style={{
        height: "64px",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
      }}
    >
      {/* Title / Greeting */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span style={{ fontSize: "14px", color: "#334155", fontWeight: "600" }}>
          {getWelcomeText()}
        </span>
      </div>

      {/* Right side: Role badge, Date, and User profile */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {/* Date Display */}
        <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
          {new Date().toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>

        {/* Role Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "4px 10px",
            backgroundColor: roleMeta.badgeBg,
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: "700",
            color: roleMeta.color,
          }}
        >
          <span>{roleMeta.icon}</span>
          <span>{roleMeta.label}</span>
        </div>

        {/* User Quick Info */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", borderLeft: "1px solid #e2e8f0", paddingLeft: "16px" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a" }}>
              {user?.name || "ተጠቃሚ"}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {user?.email || ""}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

