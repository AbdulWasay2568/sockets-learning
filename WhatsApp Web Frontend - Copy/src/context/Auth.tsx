import { createContext, useContext, useState, ReactNode } from 'react';

interface AuthContextType {
  userId: number | null;
  token: string | null;
  setUser: (id: string | number, token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [userId, setUserId] = useState<number | null>(() => {
    const id = localStorage.getItem('userId');
    return id ? parseInt(id) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));

  const setUser = (id: string | number, authToken: string) => {
    const numericId = typeof id === 'string' ? parseInt(id) : id;
    setUserId(numericId);
    setToken(authToken);
    localStorage.setItem('userId', numericId.toString());
    localStorage.setItem('token', authToken);
  };

  const logout = () => {
    setUserId(null);
    setToken(null);
    localStorage.removeItem('userId');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ userId, token, setUser, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
