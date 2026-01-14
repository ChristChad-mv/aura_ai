import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from './use-toast';
import supabase from '../../supabaseClient';

type UserPreferences = {
  theme?: 'light' | 'dark' | 'system';
  notifications?: boolean;
  language?: string;
  accessibility?: {
    fontSize?: number;
    contrast?: 'normal' | 'high';
  };
};

// Type simple qui correspond exactement à ce que retourne la fonction RPC
interface UserFromDB {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  display_name: string | null;
  avatar_url: string | null;
  preferences: UserPreferences | null;
  is_onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserInfo extends UserFromDB {
  full_name: string | null; // Calculé côté client
}

type UserInfoUpdates = Partial<{
  first_name: string;
  last_name: string;
  phone_number: string;
  display_name: string;
  avatar_url: string;
  preferences: UserPreferences;
}>;

// Types pour les réponses RPC
type SupabaseResponse<T> = {
  data: T | null;
  error: Error | null;
};

export const useUserInfo = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fonction pour obtenir les initiales à partir du nom complet
  const getInitials = () => {
    if (!userInfo?.first_name || !userInfo?.last_name) return '';
    return `${userInfo.first_name[0]}${userInfo.last_name[0]}`.toUpperCase();
  };

  useEffect(() => {
    const fetchUserInfo = async () => {
      if (!user?.id) return;

      try {
        setIsLoading(true);
        setError(null);

        const response = await supabase
          .rpc('get_user_info', { p_user_id: user.id });

        const { data, error: dbError } = response as SupabaseResponse<UserFromDB>;

        if (dbError) throw dbError;

        if (data) {
          const userInfoWithFullName: UserInfo = {
            ...data,
            full_name: data.first_name && data.last_name 
              ? `${data.first_name} ${data.last_name}`
              : null,
            preferences: data.preferences || {}
          };
          setUserInfo(userInfoWithFullName);
        }
      } catch (err) {
        const error = err as Error;
        setError(error);
        toast({
          title: "Error loading user information",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserInfo();
  }, [user?.id, toast]);

  // Fonction pour mettre à jour les informations utilisateur
  const updateUserInfo = async (updates: UserInfoUpdates) => {
    if (!user?.id || !userInfo?.email) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await supabase
        .rpc('upsert_user', {
          p_id: user.id,
          p_email: userInfo.email,
          p_first_name: updates.first_name ?? userInfo.first_name,
          p_last_name: updates.last_name ?? userInfo.last_name,
          p_phone_number: updates.phone_number ?? userInfo.phone_number,
          p_display_name: updates.display_name ?? userInfo.display_name,
          p_avatar_url: updates.avatar_url ?? userInfo.avatar_url,
          p_preferences: updates.preferences ?? userInfo.preferences
        });

      const { data, error } = response as SupabaseResponse<UserFromDB>;

      if (error) throw error;

      if (data) {
        const updatedUserInfo: UserInfo = {
          ...data,
          full_name: data.first_name && data.last_name 
            ? `${data.first_name} ${data.last_name}`
            : null,
          preferences: data.preferences || {}
        };
        setUserInfo(prev => prev ? { ...prev, ...updatedUserInfo } : updatedUserInfo);
        
        toast({
          title: "Profile updated",
          description: "Your profile information has been updated successfully.",
        });
      }

      return data;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast({
        title: "Error updating profile",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    userInfo,
    isLoading,
    error,
    getInitials,
    updateUserInfo,
  };
};