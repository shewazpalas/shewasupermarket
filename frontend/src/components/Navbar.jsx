import { getRoleMeta } from "../utils/permission.js";

const Navbar = ({ user, onLogout, onToggleMenu }) => {
  const role = (user?.role || "customer").toLowerCase();
  const roleMeta = getRoleMeta(role);

  const getWelcomeText = () => {
    if (role === "customer") return "🛍️ እንኳን ወደ ሸዋ ሱፐርማርኬት የሸቀጦች መገበያያ በደህና መጡ!";
    if (role === "cashier") return "🛒 የPOS ሽያጭና ገንዘብ መቀበያ መስኮት (Shewa POS Cashier)";
    if (role === "manager") return "👔 የሸዋ ሱፐርማርኬት አስተዳደርና ክትትል (Manager Portal)";
    return "👑 የሸዋ ሱፐርማርኬት ዋና መቆጣጠሪያ ዳሽቦርድ (Admin Dashboard)";
  };

  return (
    <header className="app-navbar">
      {/* Hamburger Toggle + Title / Greeting */}
      <div className="navbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMenu}
          aria-label="Toggle navigation menu"
          title="Menu"
        >
          ☰
        </button>
        <span className="navbar-welcome">{getWelcomeText()}</span>
      </div>

      {/* Right side: Role badge, Date, and User profile */}
      <div className="navbar-right">
        {/* Date Display */}
        <span className="navbar-date" style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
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
            whiteSpace: "nowrap",
          }}
        >
          <span>{roleMeta.icon}</span>
          <span>{roleMeta.label}</span>
        </div>

        {/* User Quick Info */}
        <div className="navbar-user">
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

