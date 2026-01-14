import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import supabase from '../../supabaseClient';

// Type simple qui correspond exactement à ce que retourne get_available_services
interface Service {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
  auth_url: string;
  category: string;
  default_scopes: string[]; // ← Changer unknown[] en string[]
  integration_status: 'active' | 'inactive' | null;
}

// Type simple qui correspond exactement à ce que retourne get_user_integrations
interface UserIntegration {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  service_logo_url: string;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: string | null;
  service_data: Record<string, unknown>;
  scopes: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Type simple qui correspond exactement à ce que retourne update_integration_status
interface IntegrationFromDB {
  id: string;
  user_id: string;
  service_id: string;
  credentials: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Types pour les réponses RPC
type SupabaseResponse<T> = {
  data: T | null;
  error: Error | null;
};

export const useIntegrations = () => {
  const { user } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [integrations, setIntegrations] = useState<UserIntegration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Récupérer les services disponibles
  const fetchServices = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      const response = await supabase.rpc('get_available_services', {
        p_user_id: user.id
      });
      const { data, error } = response as SupabaseResponse<Service[]>;
      if (error) throw error;
      setServices(data || []);
    } catch (err) {
      console.error('Error fetching services:', err);
      setError('Failed to load services');
    }
  }, [user?.id]);

  // Récupérer les intégrations de l'utilisateur
  const fetchUserIntegrations = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await supabase.rpc('get_user_integrations', {
        p_user_id: user.id
      });
      const { data, error } = response as SupabaseResponse<UserIntegration[]>;
      if (error) throw error;
      setIntegrations(data || []);
    } catch (err) {
      console.error('Error fetching user integrations:', err);
      setError('Failed to load integrations');
    }
  }, [user?.id]);

  // Fonction pour activer/désactiver une intégration
  const toggleIntegration = async (integrationId: string, isActive: boolean) => {
    if (!user?.id) return;

    try {
      const response = await supabase.rpc('update_integration_status', {
        p_integration_id: integrationId,
        p_user_id: user.id,
        p_is_active: isActive
      });
      const { data, error } = response as SupabaseResponse<IntegrationFromDB>;

      if (error) throw error;

      // Mettre à jour l'état local
      setIntegrations(prev => 
        prev.map(integration => 
          integration.id === integrationId 
            ? { ...integration, is_active: isActive }
            : integration
        )
      );
      
      return data;
    } catch (err) {
      console.error('Error updating integration status:', err);
      throw err;
    }
  };
  
  // Nouvelle fonction pour désactiver une intégration (mettre is_active à false)
  const deactivateIntegration = async (integrationId: string) => {
    return toggleIntegration(integrationId, false);
  };

  // Nouvelle fonction pour supprimer définitivement une intégration
  const deleteIntegration = async (integrationId: string) => {
    if (!user?.id) return;

    try {
      // Appel à l'API backend pour supprimer l'intégration plutôt qu'une RPC directe
      const token = await supabase.auth.getSession().then(res => res.data.session?.access_token);
      
      if (!token) {
        throw new Error('Non authentifié');
      }
      
      const { apiBaseUrl } = await import('@/lib/config');
      const response = await fetch(`${apiBaseUrl}/api/v1/integration/${integrationId}?state=${user.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Échec de la suppression de l\'intégration');
      }

      // Mettre à jour l'état local en supprimant l'intégration
      setIntegrations(prev => prev.filter(integration => integration.id !== integrationId));
      
      return { success: true };
    } catch (err) {
      console.error('Error deleting integration:', err);
      throw err;
    }
  };

  // Charger les données au montage du composant
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        await Promise.all([fetchServices(), fetchUserIntegrations()]);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [fetchServices, fetchUserIntegrations]);

  const getIntegrationForService = (serviceId: string) => {
    return integrations.find(integration => integration.service_id === serviceId);
  };

  const isServiceConnected = (serviceId: string) => {
    const integration = getIntegrationForService(serviceId);
    return integration?.is_active || false;
  };

  return {
    services,
    integrations,
    isLoading,
    error,
    toggleIntegration,
    deactivateIntegration,
    deleteIntegration,
    getIntegrationForService,
    isServiceConnected,
    refetch: () => {
      fetchServices();
      fetchUserIntegrations();
    }
  };
};