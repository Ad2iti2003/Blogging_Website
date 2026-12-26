import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { User } from '../lib/types';

interface AuthCtx { user: User | null; loading: boolean; setSession: (t: string, u: User) => void; logout: () => void; }
const AuthContext = createContext<AuthCtx>({ user: null, loading: true, setSession: () => {}, logout: () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('inkwell_token');
    if (!token) { setLoading(false); return; }
    api.me().then((res) => setUser(res.user)).catch(() => { localStorage.removeItem('inkwell_token'); setUser(null); }).finally(() => setLoading(false));
  }, []);
  const setSession = (t: string, u: User) => { localStorage.setItem('inkwell_token', t); setUser(u); };
  const logout = () => { localStorage.removeItem('inkwell_token'); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, setSession, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
