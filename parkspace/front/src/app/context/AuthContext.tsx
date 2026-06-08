import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AuthUser, loginApi, registerApi, logoutApi, refreshSession, deleteAccountApi } from '../services/auth';

interface AuthCtx {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, isOwner: boolean) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    refreshSession()
      .then((u) => { if (!ignore) { setUser(u); setIsLoading(false); } })
      .catch(() => { if (!ignore) setIsLoading(false); });
    return () => { ignore = true; };
  }, []);

  return (
    <AuthContext.Provider value={{
      user, isLoading,
      login: async (email, password) => setUser(await loginApi(email, password)),
      register: async (name, email, password, isOwner) => setUser(await registerApi(name, email, password, isOwner)),
      logout: async () => { try { await logoutApi(); } finally { setUser(null); } },
      deleteAccount: async () => { try { await deleteAccountApi(); } finally { setUser(null); } },
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
