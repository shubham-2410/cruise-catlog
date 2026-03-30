import { useState, useEffect } from "react";

export interface UserProfile {
  id: number;
  email: string;
  name: string | null;
  phone: string | null;
}

const TOKEN_KEY = "gyw_user_token";

export function useUserAuth() {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const setToken = (t: string | null) => {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
    setTokenState(t);
  };

  useEffect(() => {
    if (!token) { setUser(null); return; }
    setLoading(true);
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(u => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [token]);

  const logout = () => { setToken(null); setUser(null); };

  return { token, user, loading, setToken, setUser, logout, isAuthenticated: !!token && !!user };
}
