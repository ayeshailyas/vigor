import { useEffect, useState } from "react";
import { mockUsers } from "../data/mockUsers";
import { api } from "../services/api";
import { loadSession, saveSession, SESSION_EXPIRED } from "../utils/session";
import { AuthContext } from "./auth";

// Real accounts sign in through the backend. The sample members in mockUsers
// still work without it.

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    const signOut = () => {
      saveSession(null);
      setSession(null);
    };
    window.addEventListener(SESSION_EXPIRED, signOut);
    return () => window.removeEventListener(SESSION_EXPIRED, signOut);
  }, []);

  const account = session?.token
    ? session.user
    : mockUsers.find((member) => member.user_id === session);
  const user = account ? { ...account, isDemo: !session?.token } : null;

  // Saved right away, not in an effect: the next page's requests need the token.
  function updateSession(next) {
    saveSession(next);
    setSession(next);
  }

  async function login(email, password) {
    const demo = mockUsers.find((member) => member.email === email.trim().toLowerCase());
    if (demo) {
      updateSession(demo.user_id);
      return demo;
    }
    const { token, user: signedIn } = await api.post("/api/auth/login", { email, password });
    updateSession({ token, user: signedIn });
    return signedIn;
  }

  function logout() {
    updateSession(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
