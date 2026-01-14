import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

// AuthContext provides authentication state and actions for the app

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  refetchUser: () => Promise<void>;}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Function to refresh the access token
  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        setIsAuthenticated(false);
        setUser(null);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      setIsAuthenticated(false);
      setUser(null);
      return false;
    }
  }, []);

  // Refetch user info from API (memoized with useCallback)
  const refetchUser = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/users/me', {
        method: "GET",
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Try to refresh the token
          const refreshed = await refreshSession();
          if (refreshed) {
            // Try again after refreshing
            return refetchUser();
          }
          setUser(null);
          setIsAuthenticated(false);
          return;
        }
        throw new Error('Failed to fetch user information');
      }
      
      const userData = await response.json();
      setUser(userData);
      setIsAuthenticated(true);
    } catch (err) {
      // Éviter d'afficher un toast d'erreur pour les vérifications silencieuses
      console.error("Failed to get user info:", err);
      setUser(null);
      setIsAuthenticated(false);
    }
  }, [refreshSession]);

  // Vérifier seulement si des cookies d'authentification existent au chargement
  useEffect(() => {
    const checkCookies = () => {
      // Vérification simple des cookies sans faire d'appel API
      const hasCookies = document.cookie.includes('access_token') || 
                         document.cookie.includes('refresh_token');
      
      // Si aucun cookie, pas besoin d'essayer de récupérer la session
      if (!hasCookies) {
        setLoading(false);
        return;
      }
      
      // Si des cookies existent, alors essayer de récupérer la session
      refetchUser().finally(() => {
        setLoading(false);
      });
    };
    
    checkCookies();
  }, [refetchUser]);

  // Set up a token refresh interval - refresh every 45 minutes to stay ahead of the 1 hour expiration
  useEffect(() => {
    if (!isAuthenticated) return;
    
    const refreshInterval = setInterval(() => {
      refreshSession();
    }, 45 * 60 * 1000); // 45 minutes
    
    return () => clearInterval(refreshInterval);
  }, [isAuthenticated, refreshSession]);

  // Sign out the user
  const signOut = async () => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
      setUser(null);
      setIsAuthenticated(false);
      navigate('/login');
      toast({
        title: "Logged out", 
        description: "You successfully logged out."
      });
    } catch (error) {
      console.error('Auth error:', error);
      toast({
        title: "Authentication Error",
        description: error.message,
        variant: "destructive",
      });
      // Still clear user state on error
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    signOut,
    refreshSession,
    refetchUser
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="h-screen w-screen flex items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary" />
            <p className="text-sm text-muted-foreground">Loading...</p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};