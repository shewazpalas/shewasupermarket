import { useState, useEffect } from "react";
import userApi from "../Api/userApi.js";
import { toast } from "../context/ToastContext.jsx";

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // Create User Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    role: "cashier",
  });

  // Load current logged-in user to check permissions
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const currentRole = (currentUser?.role || "").toLowerCase();
  const isAdmin = currentRole === "admin";
  const isManager = currentRole === "manager";
  // Admin and Manager can view & manage staff roles
  const canManageRoles = isAdmin || isManager;

  const loadUsers = async (role = "") => {
    setLoading(true);
    const query = role ? `role=${role}` : "";
    const res = await userApi.getUsers(query);
    if (Array.isArray(res)) {
      setUsers(res);
    } else {
      setUsers([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers(roleFilter);
  }, [roleFilter]);

  const openCreateModal = () => {
    setFormData({
      name: "",
      phone: "",
      email: "",
      password: "",
      role: "cashier",
    });
    setShowCreateModal(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!canManageRoles) {
      toast.warning("አዲስ ተጠቃሚ ለመጨመር የ Admin ወይም Manager ፈቃድ ያስፈልጋል!");
      return;
    }

    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      toast.warning("ስም፣ Email እና Password ያስፈልጋል!");
      return;
    }

    if (formData.password.length < 6) {
      toast.warning("የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት!");
      return;
    }

    if (isManager && formData.role.toLowerCase() === "admin") {
      toast.error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚ መፍጠር አይችልም!");
      return;
    }

    setCreating(true);
    try {
      const res = await userApi.createUser(formData);
      if (res?.user) {
        toast.success(res.message || "አዲስ ተጠቃሚ በተሳካ ሁኔታ ተመዝግቧል! ✅");
        setShowCreateModal(false);
        loadUsers(roleFilter);
      } else {
        toast.error(res?.message || "ተጠቃሚ መመዝገብ አልተቻለም!");
      }
    } catch (err) {
      console.error(err);
      toast.error("ከሰርቨር ጋር መገናኘት አልተቻለም!");
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    const target = users.find((u) => u.id === userId);
    const targetRole = (target?.role || "").toLowerCase();

    // Manager CANNOT manage Admin users!
    if (isManager && targetRole === "admin") {
      toast.error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚን ማስተዳደር ወይም Role መቀየር አይችልም!");
      return;
    }

    // Manager CANNOT promote anyone to Admin!
    if (isManager && newRole.toLowerCase() === "admin") {
      toast.warning("ማናጀር ተጠቃሚን ወደ Adminነት ማሳደግ አይችልም! ይህ የአስተዳዳሪ (Admin) ብቻ ፈቃድ ነው።");
      return;
    }

    if (!canManageRoles) {
      toast.warning("Role ለመቀየር የአስተዳዳሪ (Admin) ወይም የማናጀር (Manager) ፈቃድ ያስፈልጋል!");
      return;
    }

    const res = await userApi.updateUserRole(userId, newRole);
    if (res?.user) {
      toast.success(res.message || `የተጠቃሚው ማዕረግ (Role) ወደ '${newRole}' ተቀይሯል!`);
      loadUsers(roleFilter);
    } else {
      toast.error(res?.message || "Role መቀየር አልተቻለም!");
    }
  };

  const handleDeleteUser = async (id) => {
    const target = users.find((u) => u.id === id);
    const targetRole = (target?.role || "").toLowerCase();

    // Manager CANNOT delete Admin users!
    if (isManager && targetRole === "admin") {
      toast.error("ማናጀር (Manager) የአስተዳዳሪ (Admin) ተጠቃሚን መሰረዝ አይችልም!");
      return;
    }

    if (!isAdmin) {
      toast.warning("ተጠቃሚን ከሲስተም መሰረዝ የሚችለው ዋና አስተዳዳሪ (Admin) ብቻ ነው!");
      return;
    }

    if (currentUser?.id === id) {
      toast.warning("የራስዎን አካውንት መሰረዝ አይችሉም!");
      return;
    }

    if (!window.confirm(`እርግጠኛ ነዎት ተጠቃሚ #${id} (${target?.name || target?.email}) ከሲስተም መሰረዝ ይፈልጋሉ?`)) return;

    const res = await userApi.deleteUser(id);
    if (res?.message) {
      toast.success(res.message);
      loadUsers(roleFilter);
    } else {
      toast.error(res?.message || "መሰረዝ አልተቻለም!");
    }
  };

  // Helper for badge and select styles by role
  const getRoleStyle = (role) => {
    switch (role?.toLowerCase()) {
      case "admin":
        return { bg: "#fef3c7", border: "#fde68a", color: "#92400e" };
      case "manager":
        return { bg: "#ede9fe", border: "#ddd6fe", color: "#6d28d9" };
      case "cashier":
        return { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };
      default:
        return { bg: "#f1f5f9", border: "#e2e8f0", color: "#475569" };
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            👤 የስርዓቱ ተጠቃሚዎችና ሰራተኞች (Staff & User Management)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            የሰራተኞች፣ የማናጀር፣ የካሺየር እና የደንበኞች Role አስተዳደር
          </p>
        </div>

        {/* Add User Button & Filter */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          {canManageRoles && (
            <button
              onClick={openCreateModal}
              style={{
                padding: "9px 16px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                boxShadow: "0 2px 4px rgba(37,99,235,0.2)",
              }}
            >
              ➕ አዲስ ተጠቃሚ ጨምር (Add User)
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600" }}>በማዕረግ አጣራ:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px", backgroundColor: "#fff" }}
            >
              <option value="">ሁሉም (All Roles)</option>
              <option value="admin">Admin (አስተዳዳሪ)</option>
              <option value="manager">Manager (ማናጀር)</option>
              <option value="cashier">Cashier (ካሺየር)</option>
              <option value="customer">Customer (ደንበኛ)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Permission Info Banner */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderRadius: "8px",
          marginBottom: "16px",
          fontSize: "13px",
          backgroundColor: isAdmin ? "#ecfdf5" : isManager ? "#eff6ff" : "#fef2f2",
          border: `1px solid ${isAdmin ? "#a7f3d0" : isManager ? "#bfdbfe" : "#fecaca"}`,
          color: isAdmin ? "#065f46" : isManager ? "#1e40af" : "#991b1b",
        }}
      >
        <div>
          {isAdmin ? (
            <span>👑 <strong>ዋና አስተዳዳሪ (Admin):</strong> ሙሉ ስልጣን አለዎት፤ ሁሉንም ተጠቃሚዎችና ሰራተኞች ማስተዳደር፣ Role መቀየር እና መሰረዝ ይችላሉ።</span>
          ) : isManager ? (
            <span>👔 <strong>ስራ አስኪያጅ (Manager):</strong> የካሺየር፣ የደንበኛ እና የሌሎች ሰራተኞችን Role ማስተዳደር ይችላሉ። <em>(ማስታወሻ፡ ማናጀር የአድሚን (Admin) አካውንት ማስተካከል ወይም መሰረዝ አይችልም 🔒)</em></span>
          ) : (
            <span>🔒 <strong>እይታ ብቻ (Read-Only):</strong> የተጠቃሚዎችን Role መቀየር የሚችሉት <strong>Admin</strong> ወይም <strong>Manager</strong> ብቻ ናቸው።</span>
          )}
        </div>
        <div style={{ fontSize: "12px", opacity: 0.9 }}>
          የገቡት: <strong>{currentUser?.email || "ያልታወቀ"}</strong> ({currentRole ? currentRole.toUpperCase() : "Staff"})
        </div>
      </div>

      {/* Users Table */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>መለያ (ID)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ስም (Name)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ኢሜይል (Email)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ስልክ ቁጥር</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ማዕረግ (Role)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>እርምጃዎች</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
                  ተጠቃሚዎች እየተጫኑ ነው...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>
                  ምንም ተጠቃሚ አልተገኘም
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const style = getRoleStyle(u.role);
                const isTargetAdmin = (u.role || "").toLowerCase() === "admin";
                const isSelf = currentUser?.id === u.id || currentUser?.email === u.email;

                // Manager cannot modify Admin users!
                const canModifyThisUser = isAdmin || (isManager && !isTargetAdmin);

                return (
                  <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>#{u.id}</td>
                    <td style={{ padding: "12px 16px", fontWeight: "600", fontSize: "14px", color: "#1e293b" }}>
                      {u.name || "-"} {isSelf && <span style={{ fontSize: "11px", color: "#2563eb" }}>(እርስዎ)</span>}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>{u.email}</td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>{u.phone || "-"}</td>
                    <td style={{ padding: "12px 16px" }}>
                      {isManager && isTargetAdmin ? (
                        /* Manager viewing Admin -> Protected, cannot manage */
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "12px",
                              fontWeight: "700",
                              backgroundColor: style.bg,
                              color: style.color,
                              border: `1px solid ${style.border}`,
                            }}
                          >
                            👑 Admin (አስተዳዳሪ)
                          </span>
                          <span
                            title="ማናጀር የአድሚን አካውንት ማስተካከል አይችልም"
                            style={{
                              fontSize: "11px",
                              color: "#dc2626",
                              backgroundColor: "#fef2f2",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              border: "1px solid #fecaca",
                              fontWeight: "600",
                            }}
                          >
                            🔒 የተጠበቀ (Protected)
                          </span>
                        </div>
                      ) : canModifyThisUser ? (
                        /* Admin can change to any role; Manager can only change to manager/cashier/customer (NOT admin) */
                        <select
                          value={u.role || "customer"}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontWeight: "700",
                            border: `1px solid ${style.border}`,
                            backgroundColor: style.bg,
                            color: style.color,
                            cursor: "pointer",
                          }}
                        >
                          {isAdmin && <option value="admin">Admin (አስተዳዳሪ)</option>}
                          <option value="manager">Manager (ማናጀር)</option>
                          <option value="cashier">Cashier (ካሺየር)</option>
                          <option value="customer">Customer (ደንበኛ)</option>
                        </select>
                      ) : (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "700",
                            backgroundColor: style.bg,
                            color: style.color,
                            border: `1px solid ${style.border}`,
                            textTransform: "capitalize",
                          }}
                        >
                          {u.role || "customer"}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      {isAdmin && !isSelf ? (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          style={{
                            padding: "6px 10px",
                            backgroundColor: "#fee2e2",
                            color: "#dc2626",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "600",
                          }}
                        >
                          🗑️ Delete
                        </button>
                      ) : isManager && isTargetAdmin ? (
                        <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: "600" }}>
                          🔒 Admin (አይሰረዝም)
                        </span>
                      ) : isSelf ? (
                        <span style={{ fontSize: "12px", color: "#64748b" }}>👤 እርስዎ</span>
                      ) : (
                        <span style={{ fontSize: "12px", color: "#94a3b8" }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "26px",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "440px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid #e2e8f0", paddingBottom: "10px" }}>
              <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
                ➕ አዲስ ተጠቃሚ / ሰራተኛ መመዝገቢያ (Add User)
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ሙሉ ስም (Full Name) *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ለምሳሌ: Abebe Kebede"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ስልክ ቁጥር (Phone Number)
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="ለምሳሌ: 0911223344"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ኢሜይል (Email) *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="user@shewa.com"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  የይለፍ ቃል (Password — ቢያንስ 6 ፊደል) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ማዕረግ (Role) *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                >
                  {isAdmin && <option value="admin">Admin (አስተዳዳሪ)</option>}
                  <option value="manager">Manager (ማናጀር)</option>
                  <option value="cashier">Cashier (ካሺየር)</option>
                  <option value="customer">Customer (ደንበኛ)</option>
                </select>
                {isManager && (
                  <p style={{ margin: "6px 0 0 0", fontSize: "11px", color: "#64748b" }}>
                    🔒 ማናጀር `Admin` ተጠቃሚ መፍጠር አይችልም (Manager cannot create Admin accounts)።
                  </p>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  ተመለስ (Cancel)
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  style={{
                    padding: "9px 20px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: creating ? "#94a3b8" : "#16a34a",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: creating ? "not-allowed" : "pointer",
                  }}
                >
                  {creating ? "በመመዝገብ ላይ..." : "✅ መዝግብ (Save User)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
