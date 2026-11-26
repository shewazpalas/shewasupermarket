import { useState, useEffect } from "react";
import userApi from "../Api/userApi.js";
import { toast } from "../context/ToastContext.jsx";

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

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

        {/* Filter */}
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
    </div>
  );
};

export default UsersPage;
