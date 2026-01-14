import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './use-toast';
import supabase from '../../supabaseClient';

interface LoginCredentials {
  email: string;
  password: string;
}

export const useLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const login = async ({ email, password }: LoginCredentials) => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) throw error;

      // Si la connexion réussit, rediriger vers la page d'accueil
      navigate('/');
      
      toast({
        title: "Welcome back!",
        description: "You've successfully logged in.",
      });

      return { data, error: null };
    } catch (error) {
      console.error('Login error:', error);
      
      // Message d'erreur plus convivial
      const errorMessage = error instanceof Error 
        ? error.message === 'Invalid login credentials'
          ? "Email ou mot de passe incorrect"
          : error.message
        : "Une erreur s'est produite lors de la connexion";

      toast({
        title: "Erreur de connexion",
        description: errorMessage,
        variant: "destructive",
      });

      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error('Google login error:', error);
      
      toast({
        title: "Erreur de connexion",
        description: "La connexion avec Google a échoué. Veuillez réessayer.",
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