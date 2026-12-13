import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { api } from '../api/axios';

export type UserRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
  isActive?: boolean;
  deccent: number | null;
  decagenc: number | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  center: number | null;
  agency: number | null;
  login: (username: string, password: string) => Promise<void>;
  requestAccount: (
    username: string,
    password: string,
    center: number,
    agency: number,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState<number | null>(null);
  const [agency, setAgency] = useState<number | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/users/me');
        setUser(data);
        setCenter(data.deccent);
        setAgency(data.decagenc);
      } catch {
        setUser(null);
        setCenter(null);
        setAgency(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const login = async (username: string, password: string) => {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    setUser(data.user);
    setCenter(data.user.deccent);
    setAgency(data.user.decagenc);
  };

  const requestAccount = async (
    username: string,
    password: string,
    center: number,
    agency: number,
  ) => {
    await api.post('/requests/account', {
      username,
      password,
      deccent: center,
      decagenc: agency,
    });
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setCenter(null);
      setAgency(null);
    }
  };

  const refreshUser = async () => {
    const { data } = await api.get('/users/me');
    setUser(data);
    setCenter(data.deccent);
    setAgency(data.decagenc);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        center,
        agency,
        login,
        requestAccount,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
