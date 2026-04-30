import { createContext, useContext, useState, useCallback } from "react";

const AuthContext = createContext(null);

const API = "http://localhost:5002/api/auth";
const STORAGE_KEY = "we-auth-token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [user, setUser] = useState(() => {
    const t = localStorage.getItem(STORAGE_KEY);
    if (!t) return null;
    try {
      const payload = JSON.parse(atob(t.split(".")[1]));
      return { id: payload.sub, name: payload.name, username: payload.username, permission: payload.permission };
    } catch {
      return null;
    }
  });

  const login = useCallback(async (username, password) => {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "invalid_credentials");
    }
    const data = await res.json();
    localStorage.setItem(STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const authFetch = useCallback(async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
    if (res.status === 401) {
      logout();
      throw new Error("session_expired");
    }
    return res;
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ token, user, login, logout, authFetch, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
