import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import authApi from "../Api/authApi.js";
import Navbar from "../components/Navbar.jsx";
import Sidabar from "../components/Sidabar.jsx";

const Home = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        setUser({});
      }
    }
  }, []);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    try {
      await authApi.logout();
    } catch (e) {
      // ignore
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="app-shell">
      {/* Role-Based Sidebar Navigation */}
      <Sidabar
        user={user}
        onLogout={handleLogout}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <main className="app-main">
        {/* Top Header Navbar */}
        <Navbar
          user={user}
          onLogout={handleLogout}
          onToggleMenu={() => setMobileMenuOpen((prev) => !prev)}
        />

        {/* Page Content View */}
        <div style={{ flex: 1 }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Home;
