import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './use-toast';

// useSignUp: Hook for handling user registration and Google sign up
// All comments are in English and code is cleaned up for readability

interface SignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export const useSignUp = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const signUp = async ({ email, password, firstName, lastName }: SignUpData) => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          first_name: firstName,
          last_name: lastName
        }),
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Signup failed');
      toast({
        title: "Account created successfully",
        description: "Please check your email to confirm your account.",
      });
      navigate('/login');
      return { data, error: null };
    } catch (error) {
      console.error('SignUp error:', error);
      const errorMessage = error instanceof Error 
        ? error.message.includes('email already registered')
          ? "This email address is already in use"
          : error.message
        : "An error occurred during registration";
      toast({
        title: "Sign Up Error",
        description: errorMessage,
        variant: "destructive",
      });
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  const signUpWithGoogle = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/v1/auth/google', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Google signup failed');
      // Redirection is handled by the backend
      return { data, error: null };
    } catch (error) {
      console.error('Google signup error:', error);
      toast({
        title: "Sign Up Error",
        description: "Google sign up failed. Please try again.",
        variant: "destructive",
      });
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    signUp,
    signUpWithGoogle,
    isLoading,
  };
};