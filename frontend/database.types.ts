export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
          display_name: string | null
          avatar_url: string | null
          preferences: Json | null
          is_onboarded: boolean
        }
        Insert: {
          id?: string
          email: string
          created_at?: string
          updated_at?: string
          display_name?: string | null
          avatar_url?: string | null
          preferences?: Json | null
          is_onboarded?: boolean
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
          display_name?: string | null
          avatar_url?: string | null
          preferences?: Json | null
          is_onboarded?: boolean
        }
      }
      sessions: {
        Row: {
          id: string
          user_id: string
          created_at: string
          updated_at: string
          name: string
          is_active: boolean
          metadata: Json | null
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          updated_at?: string
          name: string
          is_active?: boolean
          metadata?: Json | null
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
          name?: string
          is_active?: boolean
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      messages: {
        Row: {
          id: string
          session_id: string
          user_id: string
          created_at: string
          updated_at: string
          content: string
          role: string
          is_streaming: boolean
          metadata: Json | null
        }
        Insert: {
          id?: string
          session_id: string
          user_id: string
          created_at?: string
          updated_at?: string
          content: string
          role: string
          is_streaming?: boolean
          metadata?: Json | null
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
          content?: string
          role?: string
          is_streaming?: boolean
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      integrations: {
        Row: {
          id: string
          user_id: string
          service_id: string
          created_at: string
          updated_at: string
          is_active: boolean
          access_token: string
          refresh_token: string | null
          token_expires_at: string | null
          scopes: string[]
          credentials: Json | null
        }
        Insert: {
          id?: string
          user_id: string
          service_id: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
          access_token: string
          refresh_token?: string | null
          token_expires_at?: string | null
          scopes?: string[]
          credentials?: Json | null
        }
        Update: {
          id?: string
          user_id?: string
          service_id?: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
          access_token?: string
          refresh_token?: string | null
          token_expires_at?: string | null
          scopes?: string[]
          credentials?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "integrations_service_id_fkey"
            columns: ["service_id"]
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrations_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      services: {
        Row: {
          id: string
          name: string
          description: string
          logo_url: string
          auth_url: string | null
          token_url: string | null
          api_base_url: string
          available_scopes: string[]
          default_scopes: string[]
          category: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          description: string
          logo_url: string
          auth_url?: string | null
          token_url?: string | null
          api_base_url: string
          available_scopes?: string[]
          default_scopes?: string[]
          category: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          logo_url?: string
          auth_url?: string | null
          token_url?: string | null
          api_base_url?: string
          available_scopes?: string[]
          default_scopes?: string[]
          category?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          id: string
          user_id: string
          created_at: string
          updated_at: string
          theme: string
          language: string
          voice_id: string | null
          tts_enabled: boolean
          notification_enabled: boolean
          settings: Json
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          updated_at?: string
          theme?: string
          language?: string
          voice_id?: string | null
          tts_enabled?: boolean
          notification_enabled?: boolean
          settings?: Json
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
          theme?: string
          language?: string
          voice_id?: string | null
          tts_enabled?: boolean
          notification_enabled?: boolean
          settings?: Json
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}