/**
 * API utility functions for making requests to the backend
 * Automatically prepends the correct API base URL
 */

import { config } from './config';

/**
 * Makes a fetch request to the backend API
 * Automatically prepends the API base URL and handles common configurations
 */
export async function apiFetch(
  endpoint: string,
  options?: RequestInit
): Promise<Response> {
  // Remove leading slash if present to avoid double slashes
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // Construct full URL
  const url = `${config.apiBaseUrl}/${cleanEndpoint}`;
  
  // Merge default options with provided options
  const defaultOptions: RequestInit = {
    credentials: 'include', // Always include cookies for authentication
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  };
  
  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options?.headers,
    },
  };
  
  return fetch(url, mergedOptions);
}

/**
 * Helper function for GET requests
 */
export async function apiGet(endpoint: string, options?: RequestInit): Promise<Response> {
  return apiFetch(endpoint, { ...options, method: 'GET' });
}

/**
 * Helper function for POST requests
 */
export async function apiPost(
  endpoint: string,
  body?: unknown,
  options?: RequestInit
): Promise<Response> {
  return apiFetch(endpoint, {
    ...options,
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper function for PUT requests
 */
export async function apiPut(
  endpoint: string,
  body?: unknown,
  options?: RequestInit
): Promise<Response> {
  return apiFetch(endpoint, {
    ...options,
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper function for DELETE requests
 */
export async function apiDelete(endpoint: string, options?: RequestInit): Promise<Response> {
  return apiFetch(endpoint, { ...options, method: 'DELETE' });
}

/**
 * Helper function for PATCH requests
 */
export async function apiPatch(
  endpoint: string,
  body?: unknown,
  options?: RequestInit
): Promise<Response> {
  return apiFetch(endpoint, {
    ...options,
    method: 'PATCH',
    body: body ? JSON.stringify(body) : undefined,
  });
}
