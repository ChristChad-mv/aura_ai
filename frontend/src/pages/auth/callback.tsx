import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import supabase from '../../../supabaseClient';

export default function AuthCallback() {
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const handleCallback = async () => {
      // Get the authorization code and state from URL
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const error = params.get('error');

      // Get stored state and service from localStorage
      const storedState = localStorage.getItem('oauth_state');
      const serviceId = localStorage.getItem('oauth_service');

      // Clean up localStorage
      localStorage.removeItem('oauth_state');
      localStorage.removeItem('oauth_service');

      if (error) {
        toast({
          title: "Authentication Error",
          description: error,
          variant: "destructive",
        });
        navigate('/integrations');
        return;
      }

      try {
        // Envoyer le code au backend pour l'échanger
        const response = await fetch(`/api/v1/oauth/callback/${serviceId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({
            code,
            state,
            stored_state: storedState,
            redirect_uri: `${window.location.origin}/auth/callback`
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.detail || 'Failed to complete OAuth flow');
        }

        toast({
          title: "Service Connected",
          description: "Your account has been successfully connected!",
        });
      } catch (err) {
        console.error('Error during OAuth callback:', err);
        toast({
          title: "Connection Error",
          description: err instanceof Error ? err.message : "Failed to complete the connection",
          variant: "destructive",
        });
      }

      // Redirect back to integrations page
      navigate('/integrations');
    };

    handleCallback();
  }, [navigate, toast]);

  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-semibold mb-2">Finalizing Connection...</h2>
        <p className="text-muted-foreground">Please wait while we complete the setup.</p>
      </div>
    </div>
  );
}