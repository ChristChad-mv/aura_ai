import { useState } from 'react';
import { useToast } from './use-toast';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

// useLogin: Hook for handling user login and Google login
// All comments are in English and code is cleaned up for readability

interface LoginCredentials {
  email: string;
  password: string;
}

export const useLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { updateSession } = useAuth();
  const navigate = useNavigate();

  // Login with email and password
  const login = async ({ email, password }: LoginCredentials) => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
        credentials: 'include', // Include cookies for session
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Login failed');
      // Update session with new token
      await updateSession(data.access_token, data.refresh_token);
      toast({
        title: "Welcome back!",
        description: "You've successfully logged in.",
      });
      navigate("/");
      return { data, error: null };
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error instanceof Error 
        ? error.message === 'Invalid login credentials'
          ? "Incorrect email or password"
          : error.message
        : "An error occurred during login";
      toast({
        title: "Login Error",
        description: errorMessage,
        variant: "destructive",
      });
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  // Login with Google OAuth
  const loginWithGoogle = async () => {
    try {
      setIsLoading(true);
      // Get the authorization URL from backend
      const response = await fetch('/api/v1/auth/flow/authorize/google', {
        method: 'GET',
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to initialize Google login');
      // Redirect to Supabase OAuth flow
      window.location.href = data.authorize_url;
      return { data, error: null };
    } catch (error) {
      console.error('Google login error:', error);
      toast({
        title: "Login Error",
        description: "Google login failed. Please try again.",
        variant: "destructive",
      });
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    login,
    loginWithGoogle,
    isLoading,
  };
};