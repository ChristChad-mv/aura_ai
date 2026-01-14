import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from './use-toast';
import { apiPost } from '@/lib/api';

// Hook désactivé pour le moment, nous n'utilisons pas le rafraîchissement automatique des tokens
export const useTokenRefresh = () => {
  // Ce hook est conservé mais n'exécute aucune logique de rafraîchissement
  // Si nécessaire, nous pourrons le réactiver plus tard
  
  // Le code original est commenté ci-dessous pour référence future
  /*
  const { user, session, updateSession } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user || !session) return;

    const refreshToken = async () => {
      try {
        const response = await fetch('/api/v1/auth/refresh', {
          method: 'POST',
          credentials: 'include',  // Important pour envoyer le cookie refresh_token
        });

        if (!response.ok) {
          throw new Error('Failed to refresh session');
        }

        const data = await response.json();
        await updateSession(data.access_token, data.refresh_token);

      } catch (error) {
        console.error('Error refreshing token:', error);
        toast({
          title: "Session Error",
          description: "Failed to refresh your session. Please log in again.",
          variant: "destructive",
        });
      }
    };

    // Démarrer le timer de rafraîchissement
    const refreshTimer = setInterval(refreshToken, REFRESH_INTERVAL);

    // Nettoyer le timer quand le composant est démonté ou quand l'utilisateur se déconnecte
    return () => {
      if (refreshTimer) {
        clearInterval(refreshTimer);
      }
    };
  }, [user, session, updateSession, toast]);
  */
};