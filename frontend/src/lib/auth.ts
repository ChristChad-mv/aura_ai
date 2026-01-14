// Utilitaires pour la gestion de l'authentification
import supabase from '../../supabaseClient';

/**
 * Récupère la session active depuis Supabase
 * @returns La session active ou null si aucune session n'est active
 */
export async function getSession() {
  try {
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Error getting session:', error);
      return null;
    }
    
    return data.session;
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}