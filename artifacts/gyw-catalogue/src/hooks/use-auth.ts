import { useState, useEffect } from "react";

export function useAuth() {
  const [token, setTokenState] = useState<string | null>(() => {
    return localStorage.getItem("gyw_admin_token");
  });

  const setToken = (newToken: string | null) => {
    if (newToken) {
      localStorage.setItem("gyw_admin_token", newToken);
    } else {
      localStorage.removeItem("gyw_admin_token");
    }
    setTokenState(newToken);
  };

  const logout = () => setToken(null);

  return { token, setToken, logout, isAuthenticated: !!token };
}
