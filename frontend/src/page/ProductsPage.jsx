import { useState, useEffect } from "react";
import productsApi from "../Api/productsApi.js";
import { toast } from "../context/ToastContext.jsx";

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);

  // Check user role for permissions
  const user = (() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  })();
  const role = (user?.role || "customer").toLowerCase();
  const canManageProducts = role === "admin" || role === "manager";

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    stock: "",
    category: "General",
    barcode: "",
  });

  const loadProducts = async (searchTerm = "") => {
    setLoading(true);
    const query = searchTerm ? `search=${encodeURIComponent(searchTerm)}` : "";
    const res = await productsApi.getProducts(query);
    if (Array.isArray(res)) {
      setProducts(res);
    } else {
      setProducts([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    loadProducts(val);
  };

  // Helper: Auto-generate a unique 12-digit standard store barcode (EAN prefix 200...)
  const generateBarcode = () => {
    const time = Date.now().toString().slice(-6);
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `20${time}${rand}`;
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      price: "",
      stock: "",
      category: "General",
      barcode: generateBarcode(), // 👈 Auto-generated immediately
    });
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price,
      stock: product.stock,
      category: product.category?.name || "General",
      barcode: product.barcode || generateBarcode(),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price) {
      toast.warning("የእቃው ስም እና ዋጋ ያስፈልጋል!");
      return;
    }

    const payload = {
      name: formData.name,
      price: parseFloat(formData.price),
      stock: parseInt(formData.stock, 10) || 0,
      barcode: formData.barcode?.trim() || generateBarcode(),
    };

    if (editingProduct) {
      // Update
      const res = await productsApi.updateProduct(editingProduct.id, payload);
      if (res?.id) {
        toast.success("እቃው በተሳካ ሁኔታ ተሻሽሏል!");
        setShowModal(false);
        loadProducts(search);
      } else {
        toast.error(res?.message || "እቃውን ማሻሻል አልተቻለም!");
      }
    } else {
      // Create
      const res = await productsApi.createProduct(payload);
      if (res?.id) {
        toast.success("እቃው በተሳካ ሁኔታ ተመዝግቧል!");
        setShowModal(false);
        loadProducts(search);
      } else {
        toast.error(res?.message || "እቃውን መመዝገብ አልተቻለም!");
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("እርግጠኛ ነዎት ይህን እቃ መሰረዝ ይፈልጋሉ?")) return;
    const res = await productsApi.deleteProduct(id);
    if (res?.message) {
      toast.success(res.message);
      loadProducts(search);
    } else {
      toast.error(res?.message || "እቃውን መሰረዝ አልተቻለም!");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Top action bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            {role === "customer"
              ? "🛍️ የሸቀጦች ዝርዝርና ካታሎግ (Products Catalog)"
              : role === "cashier"
              ? "📦 የእቃዎች ዋጋና ስቶክ ማረጋገጫ (Products Price Check)"
              : "📦 የእቃዎች ዝርዝርና አስተዳደር (Products Management)"}
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            {role === "customer"
              ? "በሸዋ ሱፐርማርኬት ውስጥ ያሉ እቃዎችን መፈለግ፣ ዋጋ እና መኖራቸውን መመልከት"
              : "እቃዎችን መመዝገብ፣ ዋጋ እና ባርኮድ ማስተካከል"}
          </p>
        </div>
        {canManageProducts && (
          <button
            onClick={openAddModal}
            style={{
              padding: "10px 20px",
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            ➕ አዲስ እቃ መዝግብ (Add Product)
          </button>
        )}
      </div>

      {/* Search Input */}
      <div style={{ marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="🔍 በእቃ ስም ወይም በባርኮድ ፈልግ..."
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

      {/* Products Table */}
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
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>የእቃ ስም</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ባርኮድ</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ዋጋ (Price)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ስቶክ (Stock)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>እርምጃዎች</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
                  እቃዎቹ እየተጫኑ ነው...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>
                  ምንም እቃ አልተገኘም
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>#{p.id}</td>
                  <td style={{ padding: "12px 16px", fontSize: "14px", fontWeight: "600", color: "#1e293b" }}>
                    {p.name}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b", fontFamily: "monospace" }}>
                    {p.barcode || "-"}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "14px", fontWeight: "700", color: "#2563eb" }}>
                    {Number(p.price).toLocaleString()} ETB
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        backgroundColor: p.stock > 5 ? "#dcfce7" : "#fee2e2",
                        color: p.stock > 5 ? "#166534" : "#991b1b",
                      }}
                    >
                      {p.stock} pcs
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <button
                      onClick={() => setViewingProduct(p)}
                      style={{
                        padding: "6px 12px",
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
                      👁️ ዝርዝር (View)
                    </button>
                    {canManageProducts && (
                      <>
                        <button
                          onClick={() => openEditModal(p)}
                          style={{
                            padding: "6px 12px",
                            backgroundColor: "#f1f5f9",
                            color: "#334155",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            marginRight: "6px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "600",
                          }}
                        >
                          ✏️ Edit
                        </button>
                        <button

                          onClick={() => handleDelete(p.id)}
                          style={{
                            padding: "6px 12px",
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
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal for Add / Edit */}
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
              maxWidth: "450px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", color: "#0f172a" }}>
              {editingProduct ? "✏️ እቃ አስተካክል (Edit Product)" : "➕ አዲስ እቃ መዝግብ (Add Product)"}
            </h3>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  የእቃ ስም (Product Name) *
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
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ዋጋ በብር (Price ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  ስቶክ ብዛት (Stock Quantity)
                </label>
                <input
                  type="number"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <label style={{ fontSize: "13px", fontWeight: "600", color: "#475569" }}>
                    ባርኮድ (Barcode)
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, barcode: generateBarcode() })}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#2563eb",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    🔄 አዲስ ባርኮድ አፍልቅ (Auto Generate)
                  </button>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="e.g. 208812345678"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontFamily: "monospace",
                      fontWeight: "600",
                      fontSize: "14px",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, barcode: generateBarcode() })}
                    style={{
                      padding: "8px 12px",
                      backgroundColor: "#eff6ff",
                      color: "#1d4ed8",
                      border: "1px solid #bfdbfe",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    ⚡ አፍልቅ
                  </button>
                </div>
                <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "block" }}>
                  💡 ባርኮድ በራሱ ይፈጠራል፤ ካስፈለገ በስካነር መቃኘት ወይም አዲስ ማፍለቅ ይችላሉ።
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "14px" }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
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
                  {editingProduct ? "አሻሽል (Save Changes)" : "መዝግብ (Create)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Details Modal */}
      {viewingProduct && (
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
              maxWidth: "480px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            }}
          >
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
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#2563eb",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  የእቃ ዝርዝር መረጃ (Product Details)
                </span>
                <h3 style={{ margin: "4px 0 0 0", fontSize: "20px", color: "#0f172a" }}>
                  📦 {viewingProduct.name}
                </h3>
              </div>
              <button
                onClick={() => setViewingProduct(null)}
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

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "18px" }}>
              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#f8fafc",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>ዋጋ (Unit Price)</div>
                <div style={{ fontSize: "18px", fontWeight: "800", color: "#2563eb" }}>
                  {Number(viewingProduct.price).toLocaleString()} ETB
                </div>
              </div>

              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#f8fafc",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>የስቶክ ሁኔታ (Stock)</div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      color: viewingProduct.stock > 5 ? "#166534" : "#991b1b",
                    }}
                  >
                    {viewingProduct.stock} pcs
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "600",
                      padding: "2px 6px",
                      borderRadius: "10px",
                      backgroundColor: viewingProduct.stock > 5 ? "#dcfce7" : "#fee2e2",
                      color: viewingProduct.stock > 5 ? "#166534" : "#991b1b",
                    }}
                  >
                    {viewingProduct.stock > 5 ? "In Stock" : "Low Stock"}
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                backgroundColor: "#f8fafc",
                padding: "14px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                marginBottom: "18px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span style={{ color: "#64748b" }}>መለያ ቁጥር (Product ID):</span>
                <span style={{ fontWeight: "700", color: "#1e293b" }}>#{viewingProduct.id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span style={{ color: "#64748b" }}>ምድብ (Category):</span>
                <span style={{ fontWeight: "600", color: "#1e293b" }}>
                  {viewingProduct.category?.name || "General Goods"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span style={{ color: "#64748b" }}>ባርኮድ (Barcode):</span>
                <span style={{ fontWeight: "700", fontFamily: "monospace", color: "#0f172a" }}>
                  {viewingProduct.barcode || "ባርኮድ የለውም"}
                </span>
              </div>
              {viewingProduct.createdAt && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                  <span style={{ color: "#64748b" }}>የተመዘገበበት ቀን:</span>
                  <span style={{ color: "#334155" }}>
                    {new Date(viewingProduct.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>

            {/* Barcode visual preview */}
            {viewingProduct.barcode && (
              <div
                style={{
                  textAlign: "center",
                  padding: "10px",
                  backgroundColor: "#ffffff",
                  border: "1px dashed #cbd5e1",
                  borderRadius: "8px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    fontSize: "26px",
                    letterSpacing: "4px",
                    fontFamily: "monospace",
                    color: "#0f172a",
                  }}
                >
                  ||| | |||| | ||| ||
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", fontFamily: "monospace", marginTop: "2px" }}>
                  {viewingProduct.barcode}
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              {canManageProducts && (
                <button
                  onClick={() => {
                    const prod = viewingProduct;
                    setViewingProduct(null);
                    openEditModal(prod);
                  }}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontWeight: "600",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  ✏️ እቃውን አሻሽል (Edit)
                </button>
              )}
              <button
                onClick={() => setViewingProduct(null)}
                style={{
                  padding: "8px 20px",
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

export default ProductsPage;

