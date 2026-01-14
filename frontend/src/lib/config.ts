/**
 * Centralized configuration for the Aura AI Frontend Application
 * Manages all environment variables and API endpoints
 * It should work now...
 */

interface AppConfig {
  // API Configuration
  apiUrl: string;
  apiBaseUrl: string;
  wsUrl: string;
  
  // Supabase Configuration
  supabase: {
    url: string;
    anonKey: string;
  };
  
  // OAuth Configuration
  oauth: {
    googleClientId: string;
    spotifyClientId: string;
    microsoftClientId: string;
    notionClientId: string;
  };
  
  // App Configuration
  environment: 'development' | 'staging' | 'production';
  isDevelopment: boolean;
  isProduction: boolean;
}

/**
 * Validates that all required environment variables are present
 * Throws an error if any required variable is missing
 */
function validateEnvVars(): void {
  const requiredVars = [
    'VITE_API_URL',
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
  ];

  const missingVars = requiredVars.filter(
    (varName) => !import.meta.env[varName]
  );

  if (missingVars.length > 0) {
    const errorMessage = 
      `⚠️  Missing required environment variables: ${missingVars.join(', ')}\n\n` +
      '📋 To fix this:\n' +
      '1. Copy .env.example to .env\n' +
      '2. Fill in the required values\n' +
      '3. Restart the development server\n\n' +
      'See DEPLOYMENT.md for more information.';
    
    console.error(errorMessage);
    throw new Error(errorMessage);
  }

  // Validate URL formats
  try {
    new URL(import.meta.env.VITE_API_URL);
    new URL(import.meta.env.VITE_SUPABASE_URL);
  } catch (error) {
    throw new Error(
      'Invalid URL format in environment variables. ' +
      'Please check VITE_API_URL and VITE_SUPABASE_URL.'
    );
  }

  // Warn about missing optional OAuth credentials
  const optionalVars = [
    'VITE_GOOGLE_CLIENT_ID',
    'VITE_SPOTIFY_CLIENT_ID',
    'VITE_MICROSOFT_CLIENT_ID',
    'VITE_NOTION_CLIENT_ID',
  ];

  const missingOptional = optionalVars.filter(
    (varName) => !import.meta.env[varName]
  );

  if (missingOptional.length > 0 && import.meta.env.DEV) {
    console.warn(
      '⚠️  Optional OAuth client IDs not configured:',
      missingOptional.join(', '),
      '\n   Integration features may not work without these.'
    );
  }
}

/**
 * Builds the WebSocket URL from the API URL
 * Converts http:// to ws:// and https:// to wss://
 */
function buildWebSocketUrl(apiUrl: string): string {
  const url = new URL(apiUrl);
  const protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${url.host}/ws/`;
}

/**
 * Gets the current environment
 */
function getEnvironment(): 'development' | 'staging' | 'production' {
  const mode = import.meta.env.MODE;
  const env = import.meta.env.VITE_ENVIRONMENT;
  
  if (env === 'production' || mode === 'production') return 'production';
  if (env === 'staging') return 'staging';
  return 'development';
}

// Validate environment variables on module load
validateEnvVars();


/**
 * Gets the default API URL based on environment
 * Returns localhost for development, requires explicit config for production
 */
function getDefaultApiUrl(): string {
  const env = getEnvironment();
  if (env === 'development') {
    return 'http://localhost:8000/api/v1';
  }
  // In production, VITE_API_URL is required
  throw new Error('VITE_API_URL must be set in production environment');
}

/**
 * Gets the default API Base URL based on environment
 * Returns localhost for development, requires explicit config for production
 */
function getDefaultApiBaseUrl(): string {
  const env = getEnvironment();
  if (env === 'development') {
    return 'http://localhost:8000';
  }
  // In production, VITE_API_BASE_URL is required
  throw new Error('VITE_API_BASE_URL must be set in production environment');
}

/**
 * Gets the WebSocket URL
 * Builds from API Base URL or uses explicit VITE_WS_URL if provided
 */
function getWebSocketUrl(): string {
  // If explicitly set, use it
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  
  // Otherwise, build from API Base URL
  const baseUrl = import.meta.env.VITE_API_BASE_URL || getDefaultApiBaseUrl();
  return buildWebSocketUrl(baseUrl);
}

/**
 * Centralized application configuration
 * All API endpoints and environment variables should be accessed through this object
 */
export const config: AppConfig = {
  // API Configuration
  apiUrl: import.meta.env.VITE_API_URL || getDefaultApiUrl(),
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || getDefaultApiBaseUrl(),
  wsUrl: getWebSocketUrl(),
  
  // Supabase Configuration
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  },
  
  // OAuth Configuration
  oauth: {
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    spotifyClientId: import.meta.env.VITE_SPOTIFY_CLIENT_ID || '',
    microsoftClientId: import.meta.env.VITE_MICROSOFT_CLIENT_ID || '',
    notionClientId: import.meta.env.VITE_NOTION_CLIENT_ID || '',
  },
  
  // App Configuration
  environment: getEnvironment(),
  isDevelopment: getEnvironment() === 'development',
  isProduction: getEnvironment() === 'production',
};

// Log configuration (helpful for debugging)
console.log('🔧 App Configuration:', {
  environment: config.environment,
  apiUrl: config.apiUrl,
  apiBaseUrl: config.apiBaseUrl,
  wsUrl: config.wsUrl,
  supabaseUrl: config.supabase.url,
  // Log raw env vars for debugging
  raw_VITE_API_URL: import.meta.env.VITE_API_URL,
  raw_VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
});

// Export individual values for convenience
export const {
  apiUrl,
  apiBaseUrl,
  wsUrl,
  environment,
  isDevelopment,
  isProduction,
} = config;

export default config;
