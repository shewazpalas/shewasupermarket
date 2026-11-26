import { useState, useEffect } from "react";
import productsApi from "../Api/productsApi.js";
import customerApi from "../Api/customerApi.js";
import orderApi from "../Api/orderApi.js";
import { toast } from "../context/ToastContext.jsx";

// Bilingual Translations (Amharic & English)
const translations = {
  am: {
    posTitle: "🛒 የPOS ሽያጭ መስኮት (Cashier)",
    posSubtitle: "እቃዎችን ይቃኙ፣ ደንበኛ ይምረጡና ክፍያ ተቀብለው ደረሰኝ ያትሙ",
    searchPlaceholder: "🔍 እቃ ይፈልጉ ወይም ባርኮድ ይቃኙ (Search / Scan Barcode)...",
    scanBtn: "ስካን / ፈልግ",
    stock: "ስቶክ",
    noBarcode: "ባርኮድ የለውም",
    cartTitle: "🛒 የሽያጭ ካርት",
    clear: "አፅዳ (Clear)",
    customer: "ደንበኛ ምረጥ (Customer)",
    emptyCart: "እቃዎችን ጠቅ በማድረግ ወደ ካርት ያስገቡ",
    paymentMethod: "የክፍያ ዘዴ (Payment Method)",
    subtotal: "ንዑስ ድምር (Subtotal):",
    total: "ጠቅላላ ክፍያ (Total):",
    checkoutBtn: "💳 ክፍያ ተቀበል (Complete Sale)",
    processing: "ሽያጩ እየተመዘገበ ነው...",
    receiptHeader: "🛒 ሸዋ ሱፐርማርኬት (SHEWA POS)",
    city: "አዲስ አበባ፣ ኢትዮጵያ",
    receiptNo: "ደረሰኝ ቁጥር (Receipt #):",
    date: "ቀን (Date):",
    itemQty: "እቃ / ብዛት",
    price: "ዋጋ (ETB)",
    status: "ሁኔታ (Status):",
    paid: "የተጠናቀቀ (Paid)",
    thankYou: "ሸዋ ሱፐርማርኬትን ስለመረጡ እናመሰግናለን! 🙏",
    keepReceipt: "እባክዎ ደረሰኝዎን ይያዙ",
    printBtn: "🖨️ ደረሰኝ አትም (Print)",
    nextSaleBtn: "✅ ቀጣይ ሽያጭ (Next)",
    outOfStock: "ይቅርታ፣ ይህ እቃ ስቶክ አልቋል!",
    exceedsStock: "ከስቶክ መጠን በላይ መጨመር አይቻልም!",
    addItemsFirst: "እባክዎ መጀመሪያ እቃዎችን ወደ ካርት ያስገቡ!",
    selectCustomerFirst: "እባክዎ ደንበኛ ይምረጡ ወይም ይመዝግቡ!",
    saleFailed: "ሽያጩን ማጠናቀቅ አልተቻለም!",
    cash: "💵 ጥሬ ገንዘብ (Cash)",
    telebirr: "📱 ቴሌብር (Telebirr)",
    cbe: "🏦 ሲቢኢ ብር (CBE Birr)",
  },
  en: {
    posTitle: "🛒 POS Checkout Terminal (Cashier)",
    posSubtitle: "Scan items, choose customer, accept payment and print receipts",
    searchPlaceholder: "🔍 Search product or scan barcode...",
    scanBtn: "Scan / Find",
    stock: "Stock",
    noBarcode: "No Barcode",
    cartTitle: "🛒 Current Cart",
    clear: "Clear Cart",
    customer: "Customer",
    emptyCart: "Click products on the left to add them to cart",
    paymentMethod: "Payment Method",
    subtotal: "Subtotal:",
    total: "Total Amount:",
    checkoutBtn: "💳 Complete Sale",
    processing: "Processing sale...",
    receiptHeader: "🛒 SHEWA SUPERMARKET (POS)",
    city: "Addis Ababa, Ethiopia",
    receiptNo: "Receipt No:",
    date: "Date:",
    itemQty: "Item / Quantity",
    price: "Price (ETB)",
    status: "Status:",
    paid: "Paid & Completed",
    thankYou: "Thank you for shopping at Shewa Supermarket! 🙏",
    keepReceipt: "Please keep your receipt",
    printBtn: "🖨️ Print Receipt",
    nextSaleBtn: "✅ Next Sale",
    outOfStock: "Sorry, this product is out of stock!",
    exceedsStock: "Cannot exceed available stock quantity!",
    addItemsFirst: "Please add products to cart first!",
    selectCustomerFirst: "Please select a customer!",
    saleFailed: "Could not complete sale!",
    cash: "💵 Cash",
    telebirr: "📱 Telebirr",
    cbe: "🏦 CBE Birr",
  },
};

const PosPage = () => {
  // Language State (defaults to 'am', persistent in localStorage)
  const [lang, setLang] = useState(() => localStorage.getItem("pos_lang") || "am");
  const t = translations[lang] || translations.am;

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [completedOrder, setCompletedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    localStorage.setItem("pos_lang", newLang);
  };

  // Load products and customers
  const loadInitialData = async () => {
    const [prodsRes, custsRes] = await Promise.all([
      productsApi.getProducts(),
      customerApi.getCustomers(),
    ]);

    if (Array.isArray(prodsRes)) {
      setProducts(prodsRes);
    }
    if (Array.isArray(custsRes)) {
      setCustomers(custsRes);
      if (custsRes.length > 0) {
        setSelectedCustomerId(custsRes[0].id);
      }
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Handle barcode quick search
  const handleBarcodeSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) return;

    // Check if barcode matches
    const res = await productsApi.getProductByBarcode(search.trim());
    if (res?.id) {
      addToCart(res);
      setSearch("");
    } else {
      // Regular filter in the products list
      const filtered = await productsApi.getProducts(`search=${encodeURIComponent(search.trim())}`);
      if (Array.isArray(filtered)) setProducts(filtered);
    }
  };

  // Add product to cart
  const addToCart = (product) => {
    if (product.stock <= 0) {
      toast.warning(t.outOfStock);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.warning(`${t.exceedsStock} (${product.stock})`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prevCart, { product, quantity: 1 }];
      }
    });
  };

  // Update item quantity in cart
  const updateQuantity = (productId, change) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + change;
            if (newQty > item.product.stock) {
              toast.warning(t.exceedsStock);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  // Remove item
  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
  };

  // Clear cart
  const clearCart = () => {
    setCart([]);
  };

  // Calculate totals
  const subtotal = cart.reduce(
    (sum, item) => sum + parseFloat(item.product.price) * item.quantity,
    0
  );
  const tax = subtotal * 0.15; // 15% VAT
  const total = subtotal + tax;

  // Checkout (Calls Order Controller)
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.warning(t.addItemsFirst);
      return;
    }

    if (!selectedCustomerId) {
      toast.warning(t.selectCustomerFirst);
      return;
    }

    setLoading(true);
    setErrorMsg("");

    const orderPayload = {
      userId: parseInt(selectedCustomerId, 10),
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
      paymentMethod,
      status: "completed",
    };

    const res = await orderApi.createOrder(orderPayload);
    setLoading(false);

    if (res?.order) {
      toast.success(lang === "en" ? "Sale completed successfully! Receipt ready ✅" : "ሽያጩ በተሳካ ሁኔታ ተጠናቋል! ደረሰኝ ተዘጋጅቷል ✅");
      setCompletedOrder(res.order);
      setCart([]);
      loadInitialData(); // Refresh product stocks
    } else {
      setErrorMsg(res?.message || t.saleFailed);
      toast.error(res?.message || t.saleFailed);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Top Header with Language Switcher */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "18px",
          backgroundColor: "#ffffff",
          padding: "14px 20px",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px 0", fontSize: "20px", color: "#0f172a" }}>
            {t.posTitle}
          </h2>
          <span style={{ fontSize: "13px", color: "#64748b" }}>
            {t.posSubtitle}
          </span>
        </div>

        {/* Language Switcher Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748b" }}>
            🌐 Language:
          </span>
          <div
            style={{
              display: "flex",
              backgroundColor: "#f1f5f9",
              padding: "3px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
            }}
          >
            <button
              onClick={() => handleLanguageChange("am")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: lang === "am" ? "#2563eb" : "transparent",
                color: lang === "am" ? "#ffffff" : "#475569",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              🇪🇹 አማርኛ
            </button>
            <button
              onClick={() => handleLanguageChange("en")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: lang === "en" ? "#2563eb" : "transparent",
                color: lang === "en" ? "#ffffff" : "#475569",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              🇬🇧 English
            </button>
          </div>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {completedOrder && (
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
            zIndex: 9999,
          }}
        >
          {/* Printable Receipt CSS */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #shewa-pos-receipt, #shewa-pos-receipt * {
                visibility: visible !important;
              }
              #shewa-pos-receipt {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: 340px !important;
                padding: 12px !important;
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
            id="shewa-pos-receipt"
            style={{
              backgroundColor: "#ffffff",
              padding: "24px",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "420px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
              fontFamily: "monospace",
              color: "#0f172a",
            }}
          >
            <div style={{ textAlign: "center", borderBottom: "1px dashed #94a3b8", paddingBottom: "12px" }}>
              <h3 style={{ margin: "0 0 4px 0", fontSize: "18px", fontWeight: "800" }}>{t.receiptHeader}</h3>
              <p style={{ margin: "2px 0", fontSize: "12px", color: "#64748b" }}>{t.city}</p>
              <p style={{ margin: "2px 0", fontSize: "12px", color: "#64748b" }}>Tel: +251 911 000 000 | TIN: 0012345678</p>
              <div style={{ margin: "8px 0 0 0", borderTop: "1px dashed #cbd5e1", paddingTop: "6px" }}>
                <p style={{ margin: "2px 0", fontSize: "12px", fontWeight: "700" }}>{t.receiptNo} #{completedOrder.id}</p>
                <p style={{ margin: "2px 0", fontSize: "11px", color: "#64748b" }}>
                  {t.date} {new Date(completedOrder.createdAt || Date.now()).toLocaleString(lang === "en" ? "en-US" : "am-ET")}
                </p>
              </div>
            </div>

            <div style={{ margin: "14px 0", maxHeight: "240px", overflowY: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: "700", borderBottom: "1px solid #e2e8f0", paddingBottom: "4px", marginBottom: "6px" }}>
                <span>{t.itemQty}</span>
                <span>{t.price}</span>
              </div>
              {completedOrder.items?.map((item, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span>
                    {item.product?.name} x{item.quantity}
                  </span>
                  <span>{(item.unitPrice * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: "1px dashed #94a3b8", paddingTop: "10px", fontSize: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "800", fontSize: "16px", marginTop: "4px" }}>
                <span>{t.total}</span>
                <span>{Number(completedOrder.totalAmount).toLocaleString()} ETB</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#475569", marginTop: "6px" }}>
                <span>{t.paymentMethod}:</span>
                <span style={{ textTransform: "uppercase", fontWeight: "700" }}>{completedOrder.paymentMethod}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#475569", marginTop: "2px" }}>
                <span>{t.status}</span>
                <span style={{ color: "#16a34a", fontWeight: "700" }}>{t.paid}</span>
              </div>
            </div>

            <div style={{ textAlign: "center", borderTop: "1px dashed #cbd5e1", marginTop: "14px", paddingTop: "10px" }}>
              <p style={{ fontSize: "12px", fontWeight: "700", margin: "4px 0" }}>
                {t.thankYou}
              </p>
              <p style={{ fontSize: "10px", color: "#94a3b8", margin: 0 }}>{t.keepReceipt}</p>
            </div>

            {/* Action Buttons (Excluded from print) */}
            <div className="no-print" style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
              <button
                onClick={() => window.print()}
                style={{
                  flex: 1,
                  padding: "10px 14px",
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
                {t.printBtn}
              </button>
              <button
                onClick={() => setCompletedOrder(null)}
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
                }}
              >
                {t.nextSaleBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main POS Interface Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "20px" }}>
        {/* Left: Product Catalog & Barcode Search */}
        <div>
          <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
            <form onSubmit={handleBarcodeSearch} style={{ display: "flex", flex: 1, gap: "10px" }}>
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                }}
              />
              <button
                type="submit"
                style={{
                  padding: "12px 20px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {t.scanBtn}
              </button>
            </form>
          </div>

          {/* Products Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
              gap: "12px",
              maxHeight: "650px",
              overflowY: "auto",
              paddingRight: "6px",
            }}
          >
            {products.map((prod) => (
              <div
                key={prod.id}
                onClick={() => addToCart(prod)}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "10px",
                  padding: "14px",
                  border: "1px solid #e2e8f0",
                  cursor: "pointer",
                  transition: "transform 0.15s, box-shadow 0.15s",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 4px 6px rgba(0,0,0,0.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px", fontFamily: "monospace" }}>
                    {prod.barcode || t.noBarcode}
                  </div>
                  <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "14px", marginBottom: "6px" }}>
                    {prod.name}
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
                  <span style={{ fontWeight: "800", color: "#2563eb", fontSize: "15px" }}>
                    {Number(prod.price).toLocaleString()} ETB
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      padding: "2px 6px",
                      borderRadius: "6px",
                      backgroundColor: prod.stock > 5 ? "#dcfce7" : "#fee2e2",
                      color: prod.stock > 5 ? "#166534" : "#991b1b",
                      fontWeight: "600",
                    }}
                  >
                    {t.stock}: {prod.stock}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Cashier Cart & Checkout Panel */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "20px",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            height: "fit-content",
            boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
              {t.cartTitle}
            </h3>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                style={{
                  background: "none",
                  border: "none",
                  color: "#ef4444",
                  fontSize: "13px",
                  cursor: "pointer",
                  fontWeight: "600",
                }}
              >
                {t.clear}
              </button>
            )}
          </div>

          {/* Select Customer */}
          <div style={{ marginBottom: "14px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
              {t.customer}
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone || c.email})
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items List */}
          <div style={{ flex: 1, minHeight: "220px", maxHeight: "320px", overflowY: "auto", marginBottom: "14px" }}>
            {cart.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#94a3b8", fontSize: "14px" }}>
                {t.emptyCart}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 10px",
                      backgroundColor: "#f8fafc",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: "600", fontSize: "13px", color: "#1e293b" }}>
                        {item.product.name}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {item.product.price} ETB
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <button
                        onClick={() => updateQuantity(item.product.id, -1)}
                        style={{
                          width: "26px",
                          height: "26px",
                          borderRadius: "4px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          cursor: "pointer",
                          fontWeight: "bold",
                        }}
                      >
                        -
                      </button>
                      <span style={{ fontWeight: "700", minWidth: "20px", textAlign: "center", fontSize: "13px" }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product.id, 1)}
                        style={{
                          width: "26px",
                          height: "26px",
                          borderRadius: "4px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          cursor: "pointer",
                          fontWeight: "bold",
                        }}
                      >
                        +
                      </button>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        style={{
                          marginLeft: "6px",
                          background: "none",
                          border: "none",
                          color: "#94a3b8",
                          cursor: "pointer",
                          fontSize: "14px",
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "6px" }}>
              {t.paymentMethod}
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
              {[
                { id: "cash", label: t.cash },
                { id: "telebirr", label: t.telebirr },
                { id: "cbe", label: t.cbe },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  style={{
                    padding: "8px 4px",
                    borderRadius: "6px",
                    border: paymentMethod === m.id ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    backgroundColor: paymentMethod === m.id ? "#eff6ff" : "#ffffff",
                    fontWeight: paymentMethod === m.id ? "700" : "500",
                    color: paymentMethod === m.id ? "#1d4ed8" : "#334155",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Summary / Price Breakdown */}
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "12px", marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#64748b", marginBottom: "4px" }}>
              <span>{t.subtotal}</span>
              <span>{subtotal.toFixed(2)} ETB</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", fontWeight: "800", color: "#0f172a", marginTop: "8px" }}>
              <span>{t.total}</span>
              <span style={{ color: "#2563eb" }}>{subtotal.toFixed(2)} ETB</span>
            </div>
          </div>

          {errorMsg && (
            <div style={{ color: "#ef4444", fontSize: "13px", marginBottom: "10px", textAlign: "center" }}>
              {errorMsg}
            </div>
          )}

          {/* Checkout Button */}
          <button
            onClick={handleCheckout}
            disabled={loading || cart.length === 0}
            style={{
              padding: "14px",
              backgroundColor: cart.length === 0 ? "#94a3b8" : "#10b981",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "700",
              fontSize: "16px",
              cursor: cart.length === 0 ? "not-allowed" : "pointer",
              transition: "background-color 0.2s",
            }}
          >
            {loading ? t.processing : t.checkoutBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PosPage;
