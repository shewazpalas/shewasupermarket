import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext.jsx";
import Login from "./page/Login.jsx";
import Register from "./page/Register.jsx";
import ForgotPassword from "./page/ForgotPassword.jsx";
import Home from "./page/Home.jsx";

// Protected sub-pages
import DashboardPage from "./page/DashboardPage.jsx";
import PosPage from "./page/PosPage.jsx";
import ProductsPage from "./page/ProductsPage.jsx";
import OrdersPage from "./page/OrdersPage.jsx";
import CustomersPage from "./page/CustomersPage.jsx";
import InventoryPage from "./page/InventoryPage.jsx";
import ReportsPage from "./page/ReportsPage.jsx";
import UsersPage from "./page/UsersPage.jsx";
import SettingsPage from "./page/SettingsPage.jsx";

// Helper to get current user from localStorage safely
const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

// Route Guard for authenticated users
const ProtectedRoute = () => {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
};

// Route Guard for guest users (redirect logged in users to their role landing page)
const PublicRoute = () => {
  const token = localStorage.getItem("token");
  if (token) {
    const user = getStoredUser();
    const role = (user?.role || "customer").toLowerCase();
    if (role === "cashier") return <Navigate to="/pos" replace />;
    if (role === "customer") return <Navigate to="/products" replace />;
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};



// Role-Based Route Guard (blocks unauthorized roles from direct URL access)
const RoleRoute = ({ allowedRoles, children }) => {
  const user = getStoredUser();
  const role = (user?.role || "customer").toLowerCase();

  if (!allowedRoles.includes(role)) {
    // If not allowed, redirect to their role's home page
    if (role === "cashier") {
      return <Navigate to="/pos" replace />;
    }
    if (role === "customer") {
      return <Navigate to="/products" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children ? children : <Outlet />;
};

// Smart Home Index: determines where "/" routes based on user role
const HomeIndex = () => {
  const user = getStoredUser();
  const role = (user?.role || "customer").toLowerCase();

  if (role === "cashier") {
    return <Navigate to="/pos" replace />;
  }
  if (role === "customer") {
    return <Navigate to="/products" replace />;
  }
  return <DashboardPage />;
};

const App = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        {/* Protected Routes nested under Home layout */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />}>
            {/* Index "/" smartly redirects cashiers to /pos, customers to /products, admins/managers to Dashboard */}
            <Route index element={<HomeIndex />} />

            {/* POS: admin, manager, cashier */}
            <Route
              path="pos"
              element={
                <RoleRoute allowedRoles={["admin", "manager", "cashier"]}>
                  <PosPage />
                </RoleRoute>
              }
            />

            {/* Products: accessible to everyone (admin, manager, cashier, customer) */}
            <Route path="products" element={<ProductsPage />} />

            {/* Orders: accessible to everyone (customers see their own, staff see all) */}
            <Route path="orders" element={<OrdersPage />} />

            {/* Customers: admin, manager, cashier */}
            <Route
              path="customers"
              element={
                <RoleRoute allowedRoles={["admin", "manager", "cashier"]}>
                  <CustomersPage />
                </RoleRoute>
              }
            />

            {/* Inventory: admin, manager only */}
            <Route
              path="inventory"
              element={
                <RoleRoute allowedRoles={["admin", "manager"]}>
                  <InventoryPage />
                </RoleRoute>
              }
            />

            {/* Reports: admin, manager only */}
            <Route
              path="reports"
              element={
                <RoleRoute allowedRoles={["admin", "manager"]}>
                  <ReportsPage />
                </RoleRoute>
              }
            />

            {/* Users: admin, manager only */}
            <Route
              path="users"
              element={
                <RoleRoute allowedRoles={["admin", "manager"]}>
                  <UsersPage />
                </RoleRoute>
              }
            />

            {/* Settings: admin only */}
            <Route
              path="settings"
              element={
                <RoleRoute allowedRoles={["admin"]}>
                  <SettingsPage />
                </RoleRoute>
              }
            />
          </Route>
        </Route>

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </ToastProvider>
  );
};

export default App;
