import { useState, useEffect } from 'react';

const SESSION_ID_KEY = 'aura_session_id';

/**
 * A hook to manage a persistent user session ID using localStorage.
 *
 * This hook checks for a session ID in localStorage. If one exists, it's used.
 * If not, a new unique ID is generated and stored for future visits.
 *
 * @returns The persistent session ID for the current user, or null if not yet determined.
 */
export const useSession = (): string | null => {
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    // This code runs only on the client-side where localStorage is available.
    const storedSessionId = localStorage.getItem(SESSION_ID_KEY);

    if (storedSessionId) {
      setSessionId(storedSessionId);
    } else {
      const newSessionId = crypto.randomUUID();
      localStorage.setItem(SESSION_ID_KEY, newSessionId);
      setSessionId(newSessionId);
    }
  }, []);

  return sessionId;
};
