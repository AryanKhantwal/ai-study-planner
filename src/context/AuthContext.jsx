import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, getToken, setToken } from "../utils/api";
import { hydrate, clearCache, queueSync, flushSync } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // Restore the session on refresh: ask the server who this token belongs to.
  useEffect(() => {
    let active = true;
    async function restore() {
      if (!getToken()) {
        setInitializing(false);
        return;
      }
      try {
        const { user: me } = await api("/api/auth/me");
        await hydrate(me);
        if (active) setUser(me);
      } catch (err) {
        // Only drop the session when the server says the token is bad,
        // not when it's merely unreachable.
        if (err.status === 401) setToken(null);
      } finally {
        if (active) setInitializing(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    clearCache();
    setUser(null);
  }, []);

  // api.js fires this when the server rejects our token mid-session.
  useEffect(() => {
    window.addEventListener("asp:unauthorized", logout);
    return () => window.removeEventListener("asp:unauthorized", logout);
  }, [logout]);

  const startSession = useCallback(async ({ token, user: me }) => {
    setToken(token);
    await hydrate(me);
    setUser(me);
    return { ok: true, user: me };
  }, []);

  const signup = useCallback(
    async ({ name, email, password }) => {
      try {
        const data = await api("/api/auth/signup", { method: "POST", body: { name, email, password }, auth: false });
        return await startSession(data);
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [startSession]
  );

  const login = useCallback(
    async ({ email, password }) => {
      try {
        const data = await api("/api/auth/login", { method: "POST", body: { email, password }, auth: false });
        return await startSession(data);
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [startSession]
  );

  /** Updates the user on screen right away and saves it to the server in the background. */
  const updateUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
    queueSync(() => api("/api/auth/me", { method: "PATCH", body: updates }));
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    try {
      await api("/api/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, []);

  const deleteAccount = useCallback(
    async (password) => {
      try {
        await flushSync();
        await api("/api/auth/me", { method: "DELETE", body: { password } });
        logout();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [logout]
  );

  const value = {
    user,
    isAuthenticated: !!user,
    initializing,
    signup,
    login,
    logout,
    updateUser,
    changePassword,
    deleteAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
