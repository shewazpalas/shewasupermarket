import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import authApi from "../Api/authApi.js";
import Navbar from "../components/Navbar.jsx";
import Sidabar from "../components/Sidabar.jsx";

const Home = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState({});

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
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      {/* Role-Based Sidebar Navigation */}
      <Sidabar user={user} onLogout={handleLogout} />

      {/* Main Content Area */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto", minHeight: "100vh" }}>
        {/* Top Header Navbar */}
        <Navbar user={user} onLogout={handleLogout} />

        {/* Page Content View */}
        <div style={{ flex: 1 }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Home;
