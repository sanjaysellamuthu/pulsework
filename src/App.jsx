import React from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import {
  GlobalStyle,
  Shell,
  Topbar,
  Brand,
  Layout,
  Sidebar,
  Nav,
  NavItem,
  Main,
  Button,
} from "./styles";
import {
  LayoutDashboard,
  ListTodo,
  Users as UsersIcon,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import Users from "./pages/Users";
import Analytics from "./pages/Analytics";
import SettingsPage from "./pages/Settings";

function LayoutShell({ children }) {
  const nav = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const links = [
    ["/dashboard", "Dashboard", LayoutDashboard],
    ["/tasks", "Tasks", ListTodo],
    ...(user?.role === "admin" ? [["/users", "Users", UsersIcon]] : []),
    ["/analytics", "Analytics", BarChart3],
    ["/settings", "Settings", SettingsIcon],
  ];

  async function handleLogout() {
    await logout();
    nav("/login", { replace: true });
  }

  return (
    <Shell>
      <Topbar>
        <Brand>
          Pulse<span>Works</span>
        </Brand>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span>
            {user?.name} ({user?.role})
          </span>
          <Button
            onClick={handleLogout}
            style={{ padding: "7px 14px", fontSize: 13 }}
          >
            Logout
          </Button>
        </div>
      </Topbar>
      <Layout>
        <Sidebar>
          <Nav>
            {links.map(([path, label, Icon]) => (
              <NavItem
                key={path}
                className={location.pathname === path ? "active" : ""}
                onClick={() => nav(path)}
              >
                <Icon size={18} />
                <span className="label">{label}</span>
              </NavItem>
            ))}
          </Nav>
        </Sidebar>
        <Main>{children}</Main>
      </Layout>
    </Shell>
  );
}

function WorkspacePage({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>Loading workspace...</div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return <LayoutShell>{children}</LayoutShell>;
}

function PublicLoginRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>Loading...</div>
    );
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Login />;
}

export default function App() {
  return (
    <AuthProvider>
      <GlobalStyle />
      <Routes>
        <Route path="/login" element={<PublicLoginRoute />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<WorkspacePage><Dashboard /></WorkspacePage>} />
        <Route path="/tasks" element={<WorkspacePage><Tasks /></WorkspacePage>} />
        <Route path="/tasks/create" element={<WorkspacePage adminOnly><CreateTask /></WorkspacePage>} />
        <Route path="/users" element={<WorkspacePage adminOnly><Users /></WorkspacePage>} />
        <Route path="/analytics" element={<WorkspacePage><Analytics /></WorkspacePage>} />
        <Route path="/settings" element={<WorkspacePage><SettingsPage /></WorkspacePage>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
