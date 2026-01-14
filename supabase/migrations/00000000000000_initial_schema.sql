-- Create custom types
CREATE TYPE message_role AS ENUM ('user', 'agent');
CREATE TYPE service_category AS ENUM ('productivity', 'media', 'lifestyle', 'communication', 'storage');

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create tables with proper relationships and constraints

-- Users table
-- Note: This extends the auth.users table provided by Supabase Auth
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  preferences JSONB DEFAULT '{}'::JSONB,
  is_onboarded BOOLEAN DEFAULT FALSE NOT NULL
);

-- Create a trigger to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Sessions table for managing chat sessions
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  session_data JSONB DEFAULT '{}'::JSONB,
  session_token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,
  name TEXT,
  is_active BOOLEAN DEFAULT TRUE NOT NULL
);

CREATE TRIGGER sessions_updated_at
BEFORE UPDATE ON sessions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Messages table for storing chat history
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  role message_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  is_streaming BOOLEAN DEFAULT FALSE NOT NULL
);

-- Services table for available integrations
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  logo_url TEXT NOT NULL,
  auth_url TEXT NOT NULL,
  token_url TEXT NOT NULL,
  api_base_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  available_scopes TEXT[] NOT NULL,
  default_scopes TEXT[] NOT NULL,
  category service_category NOT NULL
);

CREATE TRIGGER services_updated_at
BEFORE UPDATE ON services
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Integrations table for user-enabled services
CREATE TABLE IF NOT EXISTS integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  scopes TEXT[] NOT NULL,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  service_user_id TEXT,
  service_data JSONB DEFAULT '{}'::JSONB,
  UNIQUE(user_id, service_id)
);

CREATE TRIGGER integrations_updated_at
BEFORE UPDATE ON integrations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- User preferences table - stores user settings
CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  theme VARCHAR DEFAULT 'light',
  language VARCHAR DEFAULT 'fr',
  voice_id VARCHAR,
  tts_enabled BOOLEAN DEFAULT true,
  notification_enabled BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}'::jsonb,
  UNIQUE(user_id)
);

-- Create a view for active integrations
CREATE OR REPLACE VIEW active_integrations AS
SELECT 
  i.user_id,
  s.id AS service_id,
  s.name AS service_name,
  s.logo_url AS service_logo,
  s.category AS service_category,
  i.is_active,
  i.scopes
FROM integrations i
JOIN services s ON i.service_id = s.id
WHERE i.is_active = TRUE;

-- Create function to get user integrations
CREATE OR REPLACE FUNCTION get_user_integrations(p_user_id UUID)
RETURNS TABLE (
  service_id TEXT,
  service_name TEXT,
  service_category service_category,
  is_active BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.name,
    s.category,
    COALESCE(i.is_active, FALSE)
  FROM services s
  LEFT JOIN integrations i ON s.id = i.service_id AND i.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Setup Row Level Security (RLS) policies
-- Users table RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_select_own ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_update_own ON users
  FOR UPDATE USING (auth.uid() = id);

-- Sessions table RLS
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY sessions_select_own ON sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY sessions_insert_own ON sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY sessions_update_own ON sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY sessions_delete_own ON sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Messages table RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY messages_select_own ON messages
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY messages_insert_own ON messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY messages_update_own ON messages
  FOR UPDATE USING (auth.uid() = user_id);

-- Integrations table RLS
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY integrations_select_own ON integrations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY integrations_insert_own ON integrations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY integrations_update_own ON integrations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY integrations_delete_own ON integrations
  FOR DELETE USING (auth.uid() = user_id);

-- Services table RLS - all users can view services
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

CREATE POLICY services_select_all ON services
  FOR SELECT USING (TRUE);

-- User preferences table RLS
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences"
  ON user_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
  ON user_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
  ON user_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- Create trigger to handle new user registrations
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NOW(), NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Add indexes for performance
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_messages_session_id ON messages(session_id);
CREATE INDEX idx_messages_user_id ON messages(user_id);
CREATE INDEX idx_integrations_user_id ON integrations(user_id);
CREATE INDEX idx_integrations_service_id ON integrations(service_id);