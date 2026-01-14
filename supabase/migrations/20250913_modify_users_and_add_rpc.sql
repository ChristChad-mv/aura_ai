-- Modification de la table users
ALTER TABLE users 
ADD COLUMN first_name TEXT,
ADD COLUMN last_name TEXT,
ADD COLUMN phone_number TEXT;

-- Fonction RPC pour insérer/mettre à jour un utilisateur
CREATE OR REPLACE FUNCTION upsert_user(
  p_id UUID,
  p_email TEXT,
  p_first_name TEXT DEFAULT NULL,
  p_last_name TEXT DEFAULT NULL,
  p_phone_number TEXT DEFAULT NULL,
  p_display_name TEXT DEFAULT NULL,
  p_avatar_url TEXT DEFAULT NULL,
  p_preferences JSONB DEFAULT '{}'::JSONB
) RETURNS users AS $$
DECLARE
  v_result users;
BEGIN
  SELECT * INTO v_result FROM users WHERE id = p_id;
  
  IF v_result.id IS NULL THEN
    INSERT INTO users (
      id,
      email,
      first_name,
      last_name,
      phone_number,
      display_name,
      avatar_url,
      preferences,
      created_at,
      updated_at
    ) VALUES (
      p_id,
      p_email,
      p_first_name,
      p_last_name,
      p_phone_number,
      p_display_name,
      p_avatar_url,
      p_preferences,
      NOW(),
      NOW()
    ) RETURNING * INTO v_result;
  ELSE
    UPDATE users SET
      email = p_email,
      first_name = p_first_name,
      last_name = p_last_name,
      phone_number = p_phone_number,
      display_name = p_display_name,
      avatar_url = p_avatar_url,
      preferences = p_preferences,
      updated_at = NOW()
    WHERE id = p_id
    RETURNING * INTO v_result;
  END IF;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction RPC pour récupérer les informations d'un utilisateur
CREATE OR REPLACE FUNCTION get_user_info(p_user_id UUID)
RETURNS users AS $$
  SELECT *
  FROM users
  WHERE id = p_user_id;
$$ LANGUAGE sql SECURITY DEFINER;

-- Fonction RPC pour récupérer tous les services disponibles
CREATE OR REPLACE FUNCTION get_available_services()
RETURNS SETOF services AS $$
  SELECT *
  FROM services
  WHERE is_enabled = true;
$$ LANGUAGE sql SECURITY DEFINER;

-- Fonction RPC pour récupérer les intégrations d'un utilisateur
CREATE OR REPLACE FUNCTION get_user_integrations(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  service_id UUID,
  service_name TEXT,
  service_logo_url TEXT,
  credentials JSONB,
  is_active BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.id,
    i.user_id,
    i.service_id,
    s.name as service_name,
    s.logo_url as service_logo_url,
    i.credentials,
    i.is_active,
    i.created_at,
    i.updated_at
  FROM integrations i
  JOIN services s ON i.service_id = s.id
  WHERE i.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction RPC pour mettre à jour le statut d'une intégration
CREATE OR REPLACE FUNCTION update_integration_status(
  p_integration_id UUID,
  p_user_id UUID,
  p_is_active BOOLEAN
)
RETURNS integrations AS $$
DECLARE
  v_result integrations;
BEGIN
  UPDATE integrations
  SET 
    is_active = p_is_active,
    updated_at = NOW()
  WHERE id = p_integration_id AND user_id = p_user_id
  RETURNING * INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;