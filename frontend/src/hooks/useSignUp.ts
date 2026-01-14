import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './use-toast';
import supabase from '../../supabaseClient';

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
      
      // 1. Créer le compte avec Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password
      });

      if (authError) throw authError;

      if (authData.user) {
        // 2. Insérer les données utilisateur via RPC
        const { data, error: dbError } = await supabase
          .rpc('upsert_user', {
            p_id: authData.user.id,
            p_email: email.trim().toLowerCase(),
            p_first_name: firstName,
            p_last_name: lastName,
            p_phone_number: null,
            p_display_name: null,
            p_avatar_url: null,
            p_preferences: {}
          });

        if (dbError) throw dbError;
      }

      toast({
        title: "Compte créé avec succès",
        description: "Veuillez vérifier votre email pour confirmer votre compte.",
      });

      navigate('/login');

      return { data: authData, error: null };
    } catch (error) {
      console.error('SignUp error:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message.includes('email already registered')
          ? "Cette adresse email est déjà utilisée"
          : error.message
        : "Une erreur s'est produite lors de l'inscription";

      toast({
        title: "Erreur d'inscription",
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
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      });

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error('Google signup error:', error);
      
      toast({
        title: "Erreur d'inscription",
        description: "L'inscription avec Google a échoué. Veuillez réessayer.",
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