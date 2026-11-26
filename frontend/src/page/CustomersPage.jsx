import { useState, useEffect } from "react";
import customerApi from "../Api/customerApi.js";
import { toast } from "../context/ToastContext.jsx";

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewHistoryCustomer, setViewHistoryCustomer] = useState(null);

  // Check user role
  const user = (() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  })();
  const role = (user?.role || "customer").toLowerCase();
  const canDeleteCustomer = role === "admin" || role === "manager";

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "password123",
  });

  const loadCustomers = async (searchTerm = "") => {
    setLoading(true);
    const query = searchTerm ? `search=${encodeURIComponent(searchTerm)}` : "";
    const res = await customerApi.getCustomers(query);
    if (Array.isArray(res)) {
      setCustomers(res);
    } else {
      setCustomers([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    loadCustomers(val);
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData({ name: "", phone: "", email: "", password: "password123" });
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingCustomer(c);
    setFormData({ name: c.name, phone: c.phone || "", email: c.email || "", password: "" });
    setShowModal(true);
  };

  const openHistoryModal = async (customerId) => {
    const res = await customerApi.getCustomerById(customerId);
    if (res?.id) {
      setViewHistoryCustomer(res);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      toast.warning("የደንበኛ ስም እና Email ያስፈልጋል!");
      return;
    }

    if (editingCustomer) {
      const res = await customerApi.updateCustomer(editingCustomer.id, {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        ...(formData.password ? { password: formData.password } : {}),
      });

      if (res?.id) {
        toast.success("የደንበኛው መረጃ በተሳካ ሁኔታ ተሻሽሏል!");
        setShowModal(false);
        loadCustomers(search);
      } else {
        toast.error(res?.message || "ማሻሻል አልተቻለም!");
      }
    } else {
      const res = await customerApi.createCustomer(formData);
      if (res?.id) {
        toast.success("አዲስ ደንበኛ በተሳካ ሁኔታ ተመዝግቧል!");
        setShowModal(false);
        loadCustomers(search);
      } else {
        toast.error(res?.message || "መመዝገብ አልተቻለም!");
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("እርግጠኛ ነዎት ይህን ደንበኛ መሰረዝ ይፈልጋሉ?")) return;
    const res = await customerApi.deleteCustomer(id);
    if (res?.deletedCustomer) {
      toast.success("ደንበኛው ተሰርዟል!");
      loadCustomers(search);
    } else {
      toast.error(res?.message || "መሰረዝ አልተቻለም!");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            👥 የደንበኞች አስተዳደር (Customer Management)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            የደንበኞችን መረጃ መመዝገብ፣ ማስተካከል እና የግዢ ታሪክ መከታተል
          </p>
        </div>
        <button
          onClick={openAddModal}
          style={{
            padding: "10px 18px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            fontWeight: "600",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
           አዲስ ደንበኛ መዝግብ (Add Customer)
        </button>
      </div>

      {/* Search */}
      <div style={{ marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="🔍 በስም፣ በስልክ ወይም በኢሜይል ፈልግ..."
          value={search}
          onChange={handleSearch}
          style={{
            width: "100%",
            maxWidth: "400px",
            padding: "10px 14px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            fontSize: "14px",
          }}
        />
      </div>

      {/* Customers Table */}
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
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ስልክ ቁጥር</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ኢሜይል (Email)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>የተገዙ ትዕዛዞች</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>እርምጃዎች</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
                  ደንበኞች እየተጫኑ ነው...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>
                  ምንም ደንበኛ አልተገኘም
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>#{c.id}</td>
                  <td style={{ padding: "12px 16px", fontSize: "14px", fontWeight: "600", color: "#1e293b" }}>
                    {c.name}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>
                    {c.phone || "-"}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>
                    {c.email}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                      }}
                    >
                      {c._count?.orders ?? 0} ትዕዛዞች
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <button
                      onClick={() => openHistoryModal(c.id)}
                      style={{
                        padding: "6px 10px",
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        marginRight: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      👁️ ዝርዝር (Details)
                    </button>
                    <button
                      onClick={() => openEditModal(c)}
                      style={{
                        padding: "6px 10px",
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        marginRight: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      ✏️ Edit
                    </button>
                    {canDeleteCustomer && (
                      <button
                        onClick={() => handleDelete(c.id)}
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
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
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
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "24px",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "420px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", fontSize: "18px" }}>
              {editingCustomer ? "✏️ ደንበኛ አስተካክል (Edit Customer)" : "➕ አዲስ ደንበኛ መዝግብ"}
            </h3>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                  የደንበኛ ሙሉ ስም *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                  ስልክ ቁጥር (Phone)
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                  ኢሜይል (Email) *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "14px" }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                >
                  ተመለስ (Cancel)
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: "#2563eb",
                    color: "#ffffff",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  {editingCustomer ? "አሻሽል (Save)" : "መዝግብ (Create)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Details & History Modal */}
      {viewHistoryCustomer && (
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
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "26px",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "540px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "28px" }}>👤</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
                    {viewHistoryCustomer.name}
                  </h3>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#9333ea",
                      backgroundColor: "#f3e8ff",
                      padding: "2px 8px",
                      borderRadius: "10px",
                    }}
                  >
                    🛍️ ደንበኛ (Customer)
                  </span>
                </div>
              </div>
              <button
                onClick={() => setViewHistoryCustomer(null)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "20px",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            {/* Profile Info Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                backgroundColor: "#f8fafc",
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                marginBottom: "16px",
                fontSize: "13px",
              }}
            >
              <div>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>መለያ ቁጥር (ID)</span>
                <strong style={{ color: "#0f172a" }}>#{viewHistoryCustomer.id}</strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>የተመዘገበበት ቀን</span>
                <span style={{ color: "#334155" }}>
                  {viewHistoryCustomer.createdAt
                    ? new Date(viewHistoryCustomer.createdAt).toLocaleDateString()
                    : "-"}
                </span>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>ስልክ ቁጥር (Phone)</span>
                <strong style={{ color: "#0f172a" }}>{viewHistoryCustomer.phone || "አልተመዘገበም"}</strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>ኢሜይል (Email)</span>
                <span style={{ color: "#2563eb", fontWeight: "600" }}>{viewHistoryCustomer.email || "-"}</span>
              </div>
            </div>

            {/* Statistics Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "18px" }}>
              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#eff6ff",
                  borderRadius: "8px",
                  border: "1px solid #bfdbfe",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#1e40af", fontWeight: "600" }}>ጠቅላላ ትዕዛዞች (Orders)</div>
                <div style={{ fontSize: "20px", fontWeight: "800", color: "#1d4ed8", marginTop: "2px" }}>
                  {viewHistoryCustomer.orders?.length ?? 0}
                </div>
              </div>

              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#ecfdf5",
                  borderRadius: "8px",
                  border: "1px solid #a7f3d0",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#065f46", fontWeight: "600" }}>ጠቅላላ ወጪ (Total Spent)</div>
                <div style={{ fontSize: "20px", fontWeight: "800", color: "#059669", marginTop: "2px" }}>
                  {Number(
                    viewHistoryCustomer.orders?.reduce(
                      (sum, o) => sum + parseFloat(o.totalAmount || 0),
                      0
                    ) || 0
                  ).toLocaleString()}{" "}
                  <span style={{ fontSize: "12px", fontWeight: "600" }}>ETB</span>
                </div>
              </div>
            </div>

            {/* Orders History Header */}
            <div style={{ marginBottom: "10px" }}>
              <h4 style={{ margin: "0 0 4px 0", fontSize: "14px", color: "#0f172a" }}>
                📜 የቅርብ ጊዜ የግዢ ታሪክ (Recent Purchases)
              </h4>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                ደንበኛው በሱፐርማርኬቱ የፈጸማቸው የቅርብ ጊዜ ግዢዎች
              </span>
            </div>

            {/* Order Items List */}
            <div style={{ maxHeight: "240px", overflowY: "auto", marginBottom: "18px" }}>
              {viewHistoryCustomer.orders?.length > 0 ? (
                viewHistoryCustomer.orders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      padding: "12px",
                      backgroundColor: "#f8fafc",
                      borderRadius: "8px",
                      marginBottom: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontWeight: "700", fontSize: "13px", color: "#0f172a" }}>
                        🧾 ደረሰኝ #{o.id}
                      </span>
                      <span style={{ fontWeight: "800", color: "#059669", fontSize: "14px" }}>
                        {Number(o.totalAmount).toLocaleString()} ETB
                      </span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}>
                      📅 {new Date(o.createdAt).toLocaleString()} | 💳 {o.paymentMethod || "Cash"}
                    </div>

                    {o.items?.length > 0 && (
                      <div style={{ fontSize: "12px", color: "#334155", backgroundColor: "#ffffff", padding: "6px 8px", borderRadius: "4px", border: "1px solid #f1f5f9" }}>
                        {o.items.map((item, idx) => (
                          <span key={idx} style={{ marginRight: "10px", display: "inline-block" }}>
                            • {item.product?.name || `Product #${item.productId}`} (x{item.quantity})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ padding: "20px", textAlign: "center", color: "#94a3b8", backgroundColor: "#f8fafc", borderRadius: "8px" }}>
                  ይህ ደንበኛ እስካሁን ምንም ግዢ አልፈጸመም።
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setViewHistoryCustomer(null)}
                style={{
                  padding: "8px 24px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                ዝጋ (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomersPage;

