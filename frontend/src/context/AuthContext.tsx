import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

// AuthContext provides authentication state and actions for the app
// All comments are now in English and code is cleaned up for readability

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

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
          setUser(null);
          return;
        }
        throw new Error('Failed to fetch user information');
      }
      const userData = await response.json();
      setUser(userData);
      console.log(userData);
    } catch (err) {
      toast({
        title: "Failed to get user info",
        description: err.message,
        variant: "destructive",
      });
      setUser(null);
    }
  }, [toast]);

  useEffect(() => {
    const checkUserSession = async () => {
      setLoading(true);
      await refetchUser();
      setLoading(false);
    };
    checkUserSession();
  }, [refetchUser]);

  // Sign out the user
  const signOut = async () => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
      setUser(null);
      navigate('/login');
      toast({
        title: "Logged out", 
        description: "You successfully log out."
      })
    } catch (error) {
      console.error('Auth error:', error);
    toast({
      title: "Authentication Error",
      description: error.message,
      variant: "destructive",
    });
    }
  };

  const value = {
    user,
    loading,
    signOut,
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