import { useState, useEffect } from "react";
import inventoryApi from "../Api/inventoryApi.js";
import productsApi from "../Api/productsApi.js";
import { toast } from "../context/ToastContext.jsx";

const InventoryPage = () => {
  const [lowStockList, setLowStockList] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [threshold, setThreshold] = useState(5);
  const [loading, setLoading] = useState(true);

  // Restock form
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [adjustType, setAdjustType] = useState("add"); // "add" or "set"
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [lowRes, prodsRes] = await Promise.all([
      inventoryApi.getLowStock(threshold),
      productsApi.getProducts(),
    ]);

    if (Array.isArray(lowRes)) {
      setLowStockList(lowRes);
    }
    if (Array.isArray(prodsRes)) {
      setAllProducts(prodsRes);
      if (prodsRes.length > 0 && !selectedProductId) {
        setSelectedProductId(prodsRes[0].id);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [threshold]);

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!selectedProductId || !quantity) {
      toast.warning("እባክዎ እቃ እና መጠን ይምረጡ!");
      return;
    }

    setSaving(true);
    const res = await inventoryApi.adjustStock({
      productId: parseInt(selectedProductId, 10),
      quantity: parseInt(quantity, 10),
      type: adjustType,
    });
    setSaving(false);

    if (res?.product) {
      toast.success(`የ '${res.product.name}' ስቶክ ወደ ${res.product.stock} ተስተካክሏል!`);
      setQuantity("");
      loadData();
    } else {
      toast.error(res?.message || "ስቶክ ማስተካከል አልተቻለም!");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            ⚠️ የስቶክ እና ኢንቬንቶሪ ቁጥጥር (Inventory & Restock)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            የሚያልቁ እቃዎችን መከታተልና አዲስ ስቶክ ማስገባት
          </p>
        </div>

        {/* Threshold selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600" }}>የማስጠንቀቂያ ገደብ (Threshold):</span>
          <select
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          >
            <option value="3">3 pcs እና ከዚያ በታች</option>
            <option value="5">5 pcs እና ከዚያ በታች</option>
            <option value="10">10 pcs እና ከዚያ በታች</option>
            <option value="20">20 pcs እና ከዚያ በታች</option>
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "20px" }}>
        {/* Low Stock List */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ padding: "16px", backgroundColor: "#fff1f2", borderBottom: "1px solid #fecdd3" }}>
            <h3 style={{ margin: 0, fontSize: "16px", color: "#9f1239" }}>
              🚨 ስቶክ ያለቀባቸው ወይም ሊያልቁ የተቃረቡ ({lowStockList.length})
            </h3>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>የእቃ ስም</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ባርኮድ</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ዋጋ</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569" }}>ቀሪ ስቶክ</th>
                <th style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>እርምጃ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>
                    እየተጫነ ነው...
                  </td>
                </tr>
              ) : lowStockList.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: "20px", textAlign: "center", color: "#16a34a" }}>
                    ✅ ሁሉም እቃዎች በቂ ስቶክ አላቸው!
                  </td>
                </tr>
              ) : (
                lowStockList.map((item) => (
                  <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", fontWeight: "600", fontSize: "14px", color: "#1e293b" }}>
                      {item.name}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b", fontFamily: "monospace" }}>
                      {item.barcode || "-"}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#2563eb", fontWeight: "600" }}>
                      {item.price} ETB
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "10px",
                          fontSize: "12px",
                          fontWeight: "700",
                          backgroundColor: item.stock === 0 ? "#f43f5e" : "#fbbf24",
                          color: "#ffffff",
                        }}
                      >
                        {item.stock} ቀሪ
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        onClick={() => {
                          setSelectedProductId(item.id);
                          setAdjustType("add");
                        }}
                        style={{
                          padding: "4px 8px",
                          backgroundColor: "#eff6ff",
                          border: "1px solid #bfdbfe",
                          borderRadius: "6px",
                          color: "#1d4ed8",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        📥 እቃ ሙላ
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Restock Action Card */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            height: "fit-content",
          }}
        >
          <h3 style={{ margin: "0 0 14px 0", fontSize: "16px", color: "#0f172a" }}>
            📥 ስቶክ መጨመሪያ / ማስተካከያ (Restock Tool)
          </h3>

          <form onSubmit={handleAdjustStock} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                እቃ ይምረጡ (Select Product)
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
              >
                {allProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (ያለው: {p.stock})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የእርምጃ አይነት (Action Type)
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setAdjustType("add")}
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: adjustType === "add" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                    backgroundColor: adjustType === "add" ? "#f0fdf4" : "#fff",
                    color: adjustType === "add" ? "#15803d" : "#475569",
                    fontWeight: "600",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  ➕ ጨምር (Add to Stock)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType("set")}
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: adjustType === "set" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    backgroundColor: adjustType === "set" ? "#eff6ff" : "#fff",
                    color: adjustType === "set" ? "#1d4ed8" : "#475569",
                    fontWeight: "600",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  🔄 ለውጥ (Set Exact Stock)
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                የብዛት መጠን (Quantity)
              </label>
              <input
                type="number"
                required
                min="0"
                placeholder="ለምሳሌ፡ 20"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              style={{
                marginTop: "10px",
                padding: "10px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              {saving ? "እየተስተካከለ ነው..." : "💾 ስቶኩን መዝግብ (Save Stock)"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InventoryPage;

