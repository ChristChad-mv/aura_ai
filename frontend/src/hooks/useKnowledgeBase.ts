import { useState, useEffect, useCallback } from 'react';
import supabase from '../../supabaseClient';
import { useAuth } from '@/context/AuthContext';

export interface UserKnowledgeBase {
  id?: string;
  preferred_name?: string;
  full_name?: string;
  timezone: string;
  language: string;
  occupation?: string;
  company?: string;
  bio?: string;
  interests?: string;
  communication_style: 'concise' | 'balanced' | 'detailed';
  email_summary_preference: 'all' | 'important_only' | 'unread_only';
  created_at?: string;
  updated_at?: string;
}

export const useKnowledgeBase = () => {
  const { user } = useAuth();
  const [knowledgeBase, setKnowledgeBase] = useState<UserKnowledgeBase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user's knowledge base data
  const fetchKnowledgeBase = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Use the unified RPC function to get complete context
      const { data, error: fetchError } = await supabase
        .rpc('get_user_complete_context', { p_user_id: user.id });

      if (fetchError) {
        throw fetchError;
      }

      // Extract knowledge_base from the complete context
      if (data && data.knowledge_base) {
        setKnowledgeBase(data.knowledge_base);
      } else {
        setKnowledgeBase(null);
      }
    } catch (err) {
      console.error('Error fetching knowledge base:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch knowledge base';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Save or update user's knowledge base data
  const saveKnowledgeBase = async (data: Omit<UserKnowledgeBase, 'id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    try {
      setError(null);

      // Use the upsert RPC function
      const { data: result, error: upsertError } = await supabase
        .rpc('upsert_user_knowledge_base', {
          p_user_id: user.id,
          p_preferred_name: data.preferred_name || null,
          p_full_name: data.full_name || null,
          p_timezone: data.timezone || 'Europe/Paris',
          p_language: data.language || 'fr',
          p_communication_style: data.communication_style || 'balanced',
          p_email_summary_preference: data.email_summary_preference || 'important_only',
          p_occupation: data.occupation || null,
          p_company: data.company || null,
          p_bio: data.bio || null,
          p_interests: data.interests || null,
        });

      if (upsertError) {
        throw upsertError;
      }

      // The RPC function returns an array, get the first element
      const savedData = Array.isArray(result) ? result[0] : result;
      setKnowledgeBase(savedData);
      return savedData;
    } catch (err) {
      console.error('Error saving knowledge base:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to save knowledge base';
      setError(errorMessage);
      throw err;
    }
  };

  // Load data on mount
  useEffect(() => {
    fetchKnowledgeBase();
  }, [fetchKnowledgeBase]);

  return {
    knowledgeBase,
    loading,
    error,
    saveKnowledgeBase,
    refreshKnowledgeBase: fetchKnowledgeBase,
  };
};
