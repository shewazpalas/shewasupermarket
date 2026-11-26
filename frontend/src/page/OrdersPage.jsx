import { useState, useEffect } from "react";
import orderApi from "../Api/orderApi.js";
import productsApi from "../Api/productsApi.js";
import customerApi from "../Api/customerApi.js";
import { toast } from "../context/ToastContext.jsx";

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Create Order Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [orderCustomer, setOrderCustomer] = useState("");
  const [orderItems, setOrderItems] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedQty, setSelectedQty] = useState(1);
  const [orderPaymentMethod, setOrderPaymentMethod] = useState("cash");
  const [orderStatus, setOrderStatus] = useState("completed");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");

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
  const isCustomer = role === "customer";
  const canUpdateStatus = role === "admin" || role === "manager" || role === "cashier";

  const loadOrders = async (status = "") => {
    setLoading(true);
    const params = [];
    if (status) params.push(`status=${status}`);
    // If logged-in user is a customer, only fetch their own orders
    if (isCustomer && user?.id) {
      params.push(`userId=${user.id}`);
    }
    const query = params.join("&");
    const res = await orderApi.getOrders(query);
    if (Array.isArray(res)) {
      setOrders(res);
    } else {
      setOrders([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders(statusFilter);
  }, [statusFilter]);

  // Open Create Order Modal
  const openCreateModal = async () => {
    setCreateError("");
    setOrderItems([]);
    setSelectedProductId("");
    setSelectedQty(1);
    setOrderPaymentMethod("cash");
    setOrderStatus(isCustomer ? "pending" : "completed");

    // Pre-populate customer ID
    if (isCustomer && user?.id) {
      setOrderCustomer(user.id);
    }

    setShowCreateModal(true);

    // Fetch products and customers in parallel
    const [prodsRes, custsRes] = await Promise.all([
      productsApi.getProducts(),
      !isCustomer ? customerApi.getCustomers() : Promise.resolve([]),
    ]);

    if (Array.isArray(prodsRes)) {
      setAvailableProducts(prodsRes);
      if (prodsRes.length > 0) {
        setSelectedProductId(prodsRes[0].id);
      }
    }

    if (Array.isArray(custsRes)) {
      setAvailableCustomers(custsRes);
      if (!isCustomer && custsRes.length > 0) {
        setOrderCustomer(custsRes[0].id);
      }
    }
  };

  // Add Item to Order list
  const handleAddItem = () => {
    if (!selectedProductId) return;
    const prod = availableProducts.find((p) => p.id === parseInt(selectedProductId, 10));
    if (!prod) return;

    const qty = parseInt(selectedQty, 10) || 1;

    if (prod.stock < qty) {
      toast.warning(`ይቅርታ፣ በስቶክ ውስጥ ያለው '${prod.name}' መጠን ${prod.stock} ብቻ ነው!`);
      return;
    }

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.product.id === prod.id);
      if (existing) {
        const newQty = existing.quantity + qty;
        if (newQty > prod.stock) {
          toast.warning(`ከስቶክ መጠን (${prod.stock}) በላይ ማዘዝ አይቻልም!`);
          return prev;
        }
        return prev.map((item) =>
          item.product.id === prod.id ? { ...item, quantity: newQty } : item
        );
      } else {
        return [...prev, { product: prod, quantity: qty }];
      }
    });

    setSelectedQty(1);
  };

  // Update Item Quantity in Order
  const handleUpdateQty = (prodId, delta) => {
    setOrderItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === prodId) {
            const nextQty = item.quantity + delta;
            if (nextQty > item.product.stock) {
              toast.warning(`ከስቶክ መጠን (${item.product.stock}) በላይ ነው!`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  // Remove Item from Order
  const handleRemoveItem = (prodId) => {
    setOrderItems((prev) => prev.filter((item) => item.product.id !== prodId));
  };

  // Calculate Order Total
  const orderTotal = orderItems.reduce(
    (sum, item) => sum + parseFloat(item.product.price) * item.quantity,
    0
  );

  // Submit Order Creation
  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    setCreateError("");

    if (orderItems.length === 0) {
      setCreateError("እባክዎ ቢያንስ አንድ እቃ ወደ ትዕዛዙ ያክሉ!");
      return;
    }

    const targetUserId = isCustomer ? user?.id : orderCustomer;
    if (!targetUserId) {
      setCreateError("እባክዎ ደንበኛ ይምረጡ!");
      return;
    }

    setSubmitting(true);
    const payload = {
      userId: parseInt(targetUserId, 10),
      items: orderItems.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
      paymentMethod: orderPaymentMethod,
      status: isCustomer ? "pending" : orderStatus,
    };

    const res = await orderApi.createOrder(payload);
    setSubmitting(false);

    if (res?.order) {
      toast.success("ትዕዛዙ በተሳካ ሁኔታ ተጠናቋል / ተመዝግቧል! ✅");
      setShowCreateModal(false);
      loadOrders(statusFilter);
      setSelectedOrder(res.order); // Open receipt view immediately
    } else {
      setCreateError(res?.message || "ትዕዛዝ መመዝገብ አልተቻለም!");
    }
  };

  // View full receipt modal
  const handleViewReceipt = async (order) => {
    if (order?.items && order.items.length > 0 && order.items[0]?.product) {
      setSelectedOrder(order);
    } else {
      try {
        const full = await orderApi.getOrderById(order.id);
        setSelectedOrder(full?.id ? full : order);
      } catch (e) {
        setSelectedOrder(order);
      }
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    if (!canUpdateStatus) return;
    try {
      const res = await orderApi.updateOrderStatus(orderId, newStatus);
      if (res?.id) {
        loadOrders(statusFilter);

        // When order status is marked as 'completed', automatically generate and show receipt!
        if (newStatus === "completed") {
          toast.success(`የትዕዛዝ #${orderId} ሁኔታ ወደ 'completed' ተቀይሯል! ደረሰኝ በራሱ ተዘጋጅቷል 🧾`);
          if (res.items && res.items.length > 0 && res.items[0]?.product) {
            setSelectedOrder(res);
          } else {
            const fullOrder = await orderApi.getOrderById(orderId);
            setSelectedOrder(fullOrder?.id ? fullOrder : res);
          }
        } else {
          toast.info(`የትዕዛዝ ሁኔታ ወደ '${newStatus}' ተቀይሯል!`);
          if (selectedOrder?.id === orderId) {
            setSelectedOrder({ ...selectedOrder, status: newStatus });
          }
        }
      } else {
        toast.error("የትዕዛዝ ሁኔታ መቀየር አልተቻለም!");
      }
    } catch (err) {
      console.error(err);
      toast.error("ስህተት ተከስቷል!");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a" }}>
            {isCustomer
              ? "🧾 የእኔ ትዕዛዞችና ደረሰኞች (My Orders & Purchases)"
              : "🧾 የትዕዛዞችና ሽያጮች ዝርዝር (Orders & Sales History)"}
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            {isCustomer
              ? "የገዟቸውን እቃዎች ዝርዝርና ደረሰኞችን እዚህ መመልከት እና አዲስ ማዘዝ ይችላሉ"
              : "የተከናወኑ ሽያጮችን መከታተል፣ አዲስ ትዕዛዝ መመዝገብና ሁኔታዎችን ማስተካከል"}
          </p>
        </div>

        {/* Action Buttons & Status Filter */}
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {/* Create Order Button */}
          <button
            onClick={openCreateModal}
            style={{
              padding: "10px 18px",
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "700",
              fontSize: "14px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 4px rgba(37,99,235,0.2)",
            }}
          >
            ➕ {isCustomer ? "አዲስ ትዕዛዝ እዘዝ (Place Order)" : "አዲስ ትዕዛዝ ፍጠር (Create Order)"}
          </button>

          {/* Filter by Status */}
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600" }}>ሁኔታ:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
            >
              <option value="">ሁሉም (All Statuses)</option>
              <option value="completed">Completed (የተጠናቀቀ)</option>
              <option value="pending">Pending (በሂደት ላይ)</option>
              <option value="cancelled">Cancelled (የተሰረዘ)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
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
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>የትዕዛዝ ቁጥር</th>
              {!isCustomer && (
                <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ደንበኛ (Customer)</th>
              )}
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ቀንና ሰዓት</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>የክፍያ ዘዴ</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ጠቅላላ ዋጋ</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569" }}>ሁኔታ (Status)</th>
              <th style={{ padding: "14px 16px", fontSize: "13px", color: "#475569", textAlign: "right" }}>እርምጃዎች</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={isCustomer ? 6 : 7} style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
                  ትዕዛዞች እየተጫኑ ነው...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={isCustomer ? 6 : 7} style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>
                  {isCustomer ? "እስካሁን ምንም የገዙት እቃ የለም። 'አዲስ ትዕዛዝ እዘዝ' የሚለውን በመጫን ይዘዙ!" : "ምንም ትዕዛዝ አልተገኘም"}
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "#0f172a" }}>
                    #{o.id}
                  </td>
                  {!isCustomer && (
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#334155" }}>
                      {o.user?.name || "Walk-in Customer"}
                    </td>
                  )}
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b" }}>
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "13px", color: "#64748b", textTransform: "capitalize" }}>
                    {o.paymentMethod || "Cash"}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: "14px", fontWeight: "700", color: "#2563eb" }}>
                    {Number(o.totalAmount).toLocaleString()} ETB
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    {canUpdateStatus ? (
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: "600",
                          border: "1px solid #cbd5e1",
                          backgroundColor:
                            o.status === "completed" ? "#dcfce7" : o.status === "cancelled" ? "#fee2e2" : "#fef3c7",
                          color:
                            o.status === "completed" ? "#15803d" : o.status === "cancelled" ? "#b91c1c" : "#854d0e",
                        }}
                      >
                        <option value="completed">Completed</option>
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    ) : (
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "700",
                          backgroundColor:
                            o.status === "completed" ? "#dcfce7" : o.status === "cancelled" ? "#fee2e2" : "#fef3c7",
                          color:
                            o.status === "completed" ? "#15803d" : o.status === "cancelled" ? "#b91c1c" : "#854d0e",
                          textTransform: "capitalize",
                        }}
                      >
                        {o.status}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <button
                      onClick={() => handleViewReceipt(o)}
                      style={{
                        padding: "6px 12px",
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      👁️ ደረሰኝ እይ (View Receipt)
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Order Modal */}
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
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "26px",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "20px", color: "#0f172a" }}>
                🛒 {isCustomer ? "አዲስ ትዕዛዝ መመዝገቢያ (Place Order)" : "አዲስ ትዕዛዝ መመዝገቢያ (Create Order)"}
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            {createError && (
              <div style={{ padding: "10px", backgroundColor: "#fee2e2", color: "#dc2626", borderRadius: "8px", fontSize: "13px", marginBottom: "14px", textAlign: "center" }}>
                ⚠️ {createError}
              </div>
            )}

            <form onSubmit={handleCreateOrderSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Customer Selection */}
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" }}>
                  የደንበኛ መረጃ (Customer)
                </label>
                {isCustomer ? (
                  <div style={{ padding: "10px 14px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", color: "#0f172a", fontWeight: "600" }}>
                    👤 {user?.name || "ደንበኛ"} ({user?.email || user?.phone || "Customer"})
                  </div>
                ) : (
                  <select
                    value={orderCustomer}
                    onChange={(e) => setOrderCustomer(e.target.value)}
                    required
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px" }}
                  >
                    {availableCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || c.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Product Picker */}
              <div style={{ backgroundColor: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
                  ➕ እቃዎችን ወደ ትዕዛዙ ጨምር (Add Items)
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    style={{ flex: 2, padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                  >
                    {availableProducts.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                        {p.name} - {p.price} ETB ({p.stock > 0 ? `ያለው፡ ${p.stock}` : "ስቶክ አልቋል"})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    value={selectedQty}
                    onChange={(e) => setSelectedQty(e.target.value)}
                    style={{ width: "70px", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px", textAlign: "center" }}
                  />

                  <button
                    type="button"
                    onClick={handleAddItem}
                    style={{
                      padding: "8px 14px",
                      backgroundColor: "#2563eb",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "700",
                      fontSize: "13px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    + አክል (Add)
                  </button>
                </div>
              </div>

              {/* Added Items List */}
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" }}>
                  የተመረጡ እቃዎች ዝርዝር ({orderItems.length} እቃዎች)
                </label>
                {orderItems.length === 0 ? (
                  <div style={{ padding: "16px", textAlign: "center", color: "#94a3b8", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px dashed #cbd5e1", fontSize: "13px" }}>
                    እስካሁን ምንም እቃ አልተመረጠም። ከላይ እቃ መርጠው "+ አክል" ይጫኑ።
                  </div>
                ) : (
                  <div style={{ maxHeight: "180px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                    {orderItems.map((item) => (
                      <div
                        key={item.product.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 14px",
                          borderBottom: "1px solid #f1f5f9",
                          backgroundColor: "#ffffff",
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: "600", fontSize: "13px", color: "#0f172a" }}>
                            {item.product.name}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            {item.product.price} ETB x {item.quantity} = {(item.product.price * item.quantity).toFixed(2)} ETB
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.product.id, -1)}
                            style={{ width: "24px", height: "24px", borderRadius: "4px", border: "1px solid #cbd5e1", background: "#f8fafc", cursor: "pointer", fontWeight: "bold" }}
                          >
                            -
                          </button>
                          <span style={{ fontWeight: "700", minWidth: "20px", textAlign: "center", fontSize: "13px" }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.product.id, 1)}
                            style={{ width: "24px", height: "24px", borderRadius: "4px", border: "1px solid #cbd5e1", background: "#f8fafc", cursor: "pointer", fontWeight: "bold" }}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.product.id)}
                            style={{ marginLeft: "8px", background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "14px", fontWeight: "bold" }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment Method & Status Grid */}
              <div style={{ display: "grid", gridTemplateColumns: isCustomer ? "1fr" : "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    የክፍያ ዘዴ (Payment Method)
                  </label>
                  <select
                    value={orderPaymentMethod}
                    onChange={(e) => setOrderPaymentMethod(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                  >
                    <option value="cash">💵 ጥሬ ገንዘብ (Cash)</option>
                    <option value="telebirr">📱 ቴሌብር (Telebirr)</option>
                    <option value="cbe">🏦 ሲቢኢ ብር (CBE Birr)</option>
                  </select>
                </div>

                {!isCustomer && (
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                      የትዕዛዝ ሁኔታ (Order Status)
                    </label>
                    <select
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                    >
                      <option value="completed">Completed (የተጠናቀቀ)</option>
                      <option value="pending">Pending (በሂደት ላይ)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Total Banner */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "14px 18px",
                  backgroundColor: "#eff6ff",
                  borderRadius: "8px",
                  border: "1px solid #bfdbfe",
                }}
              >
                <span style={{ fontSize: "14px", fontWeight: "600", color: "#1e40af" }}>
                  ጠቅላላ ሂሳብ (Total Amount):
                </span>
                <span style={{ fontSize: "20px", fontWeight: "800", color: "#1d4ed8" }}>
                  {orderTotal.toLocaleString()} ETB
                </span>
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                  }}
                >
                  ተመለስ (Cancel)
                </button>
                <button
                  type="submit"
                  disabled={submitting || orderItems.length === 0}
                  style={{
                    padding: "10px 22px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: orderItems.length === 0 ? "#94a3b8" : "#16a34a",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "14px",
                    cursor: orderItems.length === 0 ? "not-allowed" : "pointer",
                  }}
                >
                  {submitting ? "በመመዝገብ ላይ..." : "✅ ትዕዛዝ መዝግብ (Submit Order)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Details / Printable Receipt Modal */}
      {selectedOrder && (
        <div
          className="receipt-modal-backdrop"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          {/* Printable CSS for thermal / standard receipt */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #shewa-order-receipt, #shewa-order-receipt * {
                visibility: visible !important;
              }
              #shewa-order-receipt {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: 360px !important;
                padding: 16px !important;
                margin: 0 !important;
                box-shadow: none !important;
                border: none !important;
                background: #ffffff !important;
                color: #000000 !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}</style>

          <div
            id="shewa-order-receipt"
            style={{
              backgroundColor: "#ffffff",
              padding: "24px",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "440px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 12px 30px rgba(0,0,0,0.25)",
              fontFamily: "monospace, sans-serif",
              color: "#0f172a",
            }}
          >
            {/* Header: Supermarket info */}
            <div style={{ textAlign: "center", borderBottom: "1px dashed #94a3b8", paddingBottom: "12px", position: "relative" }}>
              <div className="no-print" style={{ position: "absolute", right: 0, top: 0 }}>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#64748b" }}
                >
                  ✕
                </button>
              </div>
              <h3 style={{ margin: "0 0 4px 0", fontSize: "20px", fontWeight: "800", color: "#0f172a" }}>
                🛒 ሸዋ ሱፐርማርኬት
              </h3>
              <p style={{ margin: "2px 0", fontSize: "12px", color: "#475569" }}>Shewa Supermarket PLC</p>
              <p style={{ margin: "2px 0", fontSize: "12px", color: "#64748b" }}>ቦሌ መንገድ፣ አዲስ አበባ | Bole Rd, Addis Ababa</p>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#64748b" }}>Tel: +251 911 000 000 | TIN: 0012345678</p>

              <div style={{ margin: "10px 0 0 0", borderTop: "1px dashed #cbd5e1", paddingTop: "8px", textAlign: "left", fontSize: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span><strong>ደረሰኝ ቁጥር (Receipt #):</strong></span>
                  <span style={{ fontWeight: "700" }}>#{selectedOrder.id}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2px" }}>
                  <span><strong>ቀን (Date):</strong></span>
                  <span>{new Date(selectedOrder.createdAt || Date.now()).toLocaleString("am-ET")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2px" }}>
                  <span><strong>ደንበኛ (Customer):</strong></span>
                  <span style={{ fontWeight: "600" }}>{selectedOrder.user?.name || "ተራ ደንበኛ (Walk-in)"}</span>
                </div>
                {selectedOrder.user?.phone && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2px" }}>
                    <span><strong>ስልክ (Phone):</strong></span>
                    <span>{selectedOrder.user.phone}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2px" }}>
                  <span><strong>የክፍያ ዘዴ (Payment):</strong></span>
                  <span style={{ textTransform: "uppercase", fontWeight: "700" }}>{selectedOrder.paymentMethod || "CASH"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2px", alignItems: "center" }}>
                  <span><strong>ሁኔታ (Status):</strong></span>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: selectedOrder.status === "completed" ? "#dcfce7" : "#fef3c7",
                      color: selectedOrder.status === "completed" ? "#15803d" : "#854d0e",
                      textTransform: "uppercase",
                    }}
                  >
                    {selectedOrder.status === "completed" ? "✅ COMPLETED (የተከፈለ)" : selectedOrder.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Items List */}
            <div style={{ margin: "14px 0", maxHeight: "220px", overflowY: "auto" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "2fr 1fr 1fr 1fr",
                  fontSize: "11px",
                  fontWeight: "700",
                  borderBottom: "1px solid #cbd5e1",
                  paddingBottom: "6px",
                  marginBottom: "6px",
                  color: "#334155",
                }}
              >
                <span>ዕቃ (Item)</span>
                <span style={{ textAlign: "center" }}>ብዛት</span>
                <span style={{ textAlign: "right" }}>ዋጋ</span>
                <span style={{ textAlign: "right" }}>ጠቅላላ</span>
              </div>
              {selectedOrder.items?.map((item, idx) => {
                const pName = item.product?.name || `ዕቃ #${item.productId}`;
                const qty = item.quantity || 1;
                const unitPrice = parseFloat(item.unitPrice || item.product?.price || 0);
                const lineTotal = unitPrice * qty;
                return (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1fr 1fr 1fr",
                      fontSize: "12px",
                      marginBottom: "6px",
                      color: "#1e293b",
                    }}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {pName}
                    </span>
                    <span style={{ textAlign: "center" }}>x{qty}</span>
                    <span style={{ textAlign: "right" }}>{unitPrice.toFixed(2)}</span>
                    <span style={{ textAlign: "right", fontWeight: "600" }}>{lineTotal.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>

            {/* Totals & Grand Total */}
            <div style={{ borderTop: "1px dashed #94a3b8", paddingTop: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "800", fontSize: "16px", color: "#0f172a" }}>
                <span>ጠቅላላ ክፍያ (Total):</span>
                <span style={{ color: "#16a34a" }}>
                  {Number(selectedOrder.totalAmount).toLocaleString()} ETB
                </span>
              </div>
            </div>

            {/* Paid Stamp / Completed Notice */}
            {selectedOrder.status === "completed" && (
              <div
                style={{
                  margin: "12px 0 6px 0",
                  padding: "6px",
                  border: "2px dashed #16a34a",
                  borderRadius: "8px",
                  textAlign: "center",
                  color: "#16a34a",
                  fontWeight: "800",
                  fontSize: "13px",
                  letterSpacing: "1px",
                }}
              >
                ⭐ PAID / ክፍያው ተጠናቋል ⭐
              </div>
            )}

            {/* Quick action to complete if not completed */}
            {canUpdateStatus && selectedOrder.status !== "completed" && (
              <div className="no-print" style={{ margin: "12px 0 6px 0" }}>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedOrder.id, "completed")}
                  style={{
                    width: "100%",
                    padding: "10px",
                    backgroundColor: "#16a34a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  ✅ ትዕዛዙን አጠናቅና ደረሰኝ አዘጋጅ (Mark Completed)
                </button>
              </div>
            )}

            {/* Footer note */}
            <div style={{ textAlign: "center", borderTop: "1px dashed #cbd5e1", marginTop: "12px", paddingTop: "8px" }}>
              <p style={{ fontSize: "11px", fontWeight: "700", margin: "2px 0", color: "#334155" }}>
                ስለጎበኙን እናመሰግናለን! እንደገና ይጎብኙን!
              </p>
              <p style={{ fontSize: "10px", color: "#94a3b8", margin: 0 }}>
                Thank you for shopping with us! Please keep this receipt.
              </p>
            </div>

            {/* Modal Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                🖨️ ደረሰኝ አትም (Print Receipt)
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                style={{
                  padding: "10px 18px",
                  backgroundColor: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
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

export default OrdersPage;
