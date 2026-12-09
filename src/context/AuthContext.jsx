import React, { createContext, useContext, useEffect, useState } from "react";
import { getMeApi, logoutApi } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("pulseworks_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function handleExpiredSession() {
      localStorage.removeItem("pulseworks_token");
      localStorage.removeItem("pulseworks_user");
      setUser(null);
    }

    window.addEventListener("pulseworks:session-expired", handleExpiredSession);
    let active = true;
    async function verifySession() {
      const token = localStorage.getItem("pulseworks_token");
      if (!token) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }
      try {
        const res = await getMeApi();
        if (active && res?.success && res?.user) {
          setUser(res.user);
          localStorage.setItem("pulseworks_user", JSON.stringify(res.user));
        }
      } catch {
        if (active) {
          localStorage.removeItem("pulseworks_token");
          localStorage.removeItem("pulseworks_user");
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();
    return () => {
      active = false;
      window.removeEventListener(
        "pulseworks:session-expired",
        handleExpiredSession,
      );
    };
  }, []);

  function setAuthSession(nextUser, token) {
    if (token) {
      localStorage.setItem("pulseworks_token", token);
    }
    if (nextUser) {
      localStorage.setItem("pulseworks_user", JSON.stringify(nextUser));
    }
    setUser(nextUser);
  }

  async function logout() {
    try {
      await logoutApi();
    } catch {
      // Ignore network errors on logout and clear local session anyway
    } finally {
      localStorage.removeItem("pulseworks_token");
      localStorage.removeItem("pulseworks_user");
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, setAuthSession, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
