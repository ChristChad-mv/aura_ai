import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import supabase from '../../supabaseClient';

// Session type based on Supabase schema
export interface Session {
  id: string;
  user_id: string;
  name: string | null;
  created_at: string;
  updated_at: string;
  session_data: Record<string, unknown> | null;
  session_token: string;
  is_active: boolean;
}

// Message type based on Supabase schema
export interface Message {
  id: string;
  session_id: string;
  user_id: string;
  content: string;
  role: 'user' | 'agent';
  created_at: string;
  is_streaming: boolean;
}

interface UseChatSessionsReturn {
  sessions: Session[];
  currentSession: Session | null;
  messages: Message[];
  isLoading: boolean;
  error: Error | null;
  createSession: (name?: string) => Promise<Session | null>;
  selectSession: (sessionId: string) => void;
  sendMessage: (content: string, role: 'user' | 'agent') => Promise<Message | null>;
  updateStreamingMessage: (messageId: string, content: string, isComplete: boolean) => Promise<void>;
}

export const useChatSessions = (): UseChatSessionsReturn => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch user's chat sessions
  useEffect(() => {
    const fetchSessions = async () => {
      if (!user) {
        setSessions([]);
        setCurrentSession(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        setSessions(data || []);
        
        // If there's at least one session, set it as current
        if (data && data.length > 0 && !currentSession) {
          setCurrentSession(data[0]);
        }
      } catch (err) {
        console.error('Error fetching chat sessions:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch chat sessions'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchSessions();
  }, [user, currentSession]);

  // Fetch messages for the current session
  useEffect(() => {
    const fetchMessages = async () => {
      if (!currentSession) {
        setMessages([]);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('session_id', currentSession.id)
          .order('created_at', { ascending: true });

        if (error) {
          throw error;
        }

        setMessages(data || []);
      } catch (err) {
        console.error('Error fetching messages:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch messages'));
      }
    };

    fetchMessages();

    // Set up real-time subscription for messages
    const subscription = supabase
      .channel(`messages:session=${currentSession?.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `session_id=eq.${currentSession?.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((currentMessages) => [...currentMessages, payload.new as Message]);
          } else if (payload.eventType === 'UPDATE') {
            setMessages((currentMessages) =>
              currentMessages.map((message) =>
                message.id === payload.new.id ? (payload.new as Message) : message
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [currentSession]);

  // Create a new chat session
  const createSession = async (name?: string): Promise<Session | null> => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { data, error } = await supabase
        .from('sessions')
        .insert([
          {
            user_id: user.id,
            name: name || `Session ${new Date().toLocaleString()}`,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Add to sessions list and set as current
      setSessions((prev) => [data, ...prev]);
      setCurrentSession(data);

      return data;
    } catch (err) {
      console.error('Error creating session:', err);
      setError(err instanceof Error ? err : new Error('Failed to create session'));
      return null;
    }
  };

  // Select a specific session
  const selectSession = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      setCurrentSession(session);
    }
  };

  // Send a new message in the current session
  const sendMessage = async (content: string, role: 'user' | 'agent'): Promise<Message | null> => {
    if (!user) throw new Error('User not authenticated');
    if (!currentSession) throw new Error('No active session');

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([
          {
            session_id: currentSession.id,
            user_id: user.id,
            content,
            role,
            is_streaming: role === 'agent', // For streaming responses
          },
        ])
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err : new Error('Failed to send message'));
      return null;
    }
  };

  // Update a streaming message content
  const updateStreamingMessage = async (
    messageId: string,
    content: string,
    isComplete: boolean
  ): Promise<void> => {
    try {
      const { error } = await supabase
        .from('messages')
        .update({
          content,
          is_streaming: !isComplete,
        })
        .eq('id', messageId);

      if (error) {
        throw error;
      }
    } catch (err) {
      console.error('Error updating streaming message:', err);
      setError(err instanceof Error ? err : new Error('Failed to update streaming message'));
    }
  };

  return {
    sessions,
    currentSession,
    messages,
    isLoading,
    error,
    createSession,
    selectSession,
    sendMessage,
    updateStreamingMessage,
  };
};