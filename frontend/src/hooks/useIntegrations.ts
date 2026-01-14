import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import supabase from '../../supabaseClient';
import { Database } from '../../database.types';

type Service = Database['public']['Tables']['services']['Row'];
type Integration = Database['public']['Tables']['integrations']['Row'];

interface UseIntegrationsReturn {
  services: Service[];
  userIntegrations: Integration[];
  activeIntegrations: string[];
  isLoading: boolean;
  error: Error | null;
  connectService: (serviceId: string) => Promise<void>;
  disconnectService: (serviceId: string) => Promise<boolean>;
  isServiceConnected: (serviceId: string) => boolean;
}

export const useIntegrations = (): UseIntegrationsReturn => {
  const { user } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [userIntegrations, setUserIntegrations] = useState<Integration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch all available services
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .order('name');

        if (error) {
          throw error;
        }

        setServices(data || []);
      } catch (err) {
        console.error('Error fetching services:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch services'));
      }
    };

    fetchServices();
  }, []);

  // Fetch user's integrations when user is authenticated
  useEffect(() => {
    const fetchUserIntegrations = async () => {
      if (!user) {
        setUserIntegrations([]);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('integrations')
          .select('*')
          .eq('user_id', user.id);

        if (error) {
          throw error;
        }

        setUserIntegrations(data || []);
      } catch (err) {
        console.error('Error fetching user integrations:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch integrations'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserIntegrations();
  }, [user]);

  // Calculate active integrations
  const activeIntegrations = userIntegrations
    .filter(integration => integration.is_active)
    .map(integration => integration.service_id);

  // Check if a specific service is connected
  const isServiceConnected = (serviceId: string): boolean => {
    return activeIntegrations.includes(serviceId);
  };

  // Connect a new service
  const connectService = async (serviceId: string): Promise<void> => {
    if (!user) throw new Error('User not authenticated');
    
    // Find the service details
    const service = services.find(s => s.id === serviceId);
    if (!service) throw new Error('Service not found');
    
    // For OAuth services, redirect to the auth URL
    if (service.auth_url) {
      // You would need to implement OAuth flow here
      // This is a placeholder for the OAuth flow
      // In a real app, you'd generate proper state and redirect URLs
      
      const redirectUri = `${window.location.origin}/auth/callback`;
      const state = crypto.randomUUID();
      
      // Save state in localStorage to verify the callback
      localStorage.setItem('oauth_state', state);
      localStorage.setItem('oauth_service', serviceId);
      
      // Construct OAuth URL
      const authUrl = new URL(service.auth_url);
      authUrl.searchParams.append('client_id', import.meta.env.VITE_OAUTH_CLIENT_ID || '');
      authUrl.searchParams.append('redirect_uri', redirectUri);
      authUrl.searchParams.append('scope', service.default_scopes.join(' '));
      authUrl.searchParams.append('response_type', 'code');
      authUrl.searchParams.append('state', state);
      
      // Redirect user to authorization page
      window.location.href = authUrl.toString();
    }
    
    // For non-OAuth services (like API key based ones)
    // You would implement a different flow here
  };

  // Disconnect a service
  const disconnectService = async (serviceId: string): Promise<boolean> => {
    if (!user) throw new Error('User not authenticated');
    
    try {
      // Find the integration to disconnect
      const integration = userIntegrations.find(
        i => i.service_id === serviceId && i.user_id === user.id
      );
      
      if (!integration) return false;
      
      // Update the integration to mark it as inactive
      const { error } = await supabase
        .from('integrations')
        .update({ is_active: false })
        .eq('id', integration.id);
        
      if (error) throw error;
      
      // Update the local state
      setUserIntegrations(prevIntegrations => 
        prevIntegrations.map(i => 
          i.id === integration.id ? { ...i, is_active: false } : i
        )
      );
      
      return true;
    } catch (err) {
      console.error('Error disconnecting service:', err);
      setError(err instanceof Error ? err : new Error('Failed to disconnect service'));
      return false;
    }
  };

  return {
    services,
    userIntegrations,
    activeIntegrations,
    isLoading,
    error,
    connectService,
    disconnectService,
    isServiceConnected,
  };
};