import { createClient } from '@supabase/supabase-js';

import { supabaseConfig } from '../../environments/supabase.config';

/** true once .env contains URL and key */
export const isSupabaseConfigured = !!supabaseConfig.url && !!supabaseConfig.anonKey;

export const supabase = createClient(
  supabaseConfig.url || 'http://localhost:54321',
  supabaseConfig.anonKey || 'not-configured',
);

/**
 * Turns technical errors into messages that say what happened and what to do
 * (ISO 9241-110 error tolerance: understandable error messages).
 */
export function errorMessage(err: unknown): string {
  const raw = err && typeof err === 'object' && 'message' in err ? String((err as { message: string }).message) : '';

  if (!navigator.onLine || /Failed to fetch|NetworkError|Load failed/i.test(raw)) {
    return 'No internet connection. Check your connection and try again.';
  }
  if (/JWT expired|invalid JWT|refresh token/i.test(raw)) {
    return 'Your session has expired. Please log in again.';
  }
  if (/rate limit/i.test(raw)) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (/User already registered/i.test(raw)) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (/Password should be/i.test(raw)) {
    return 'Your password needs at least 6 characters.';
  }
  if (/email.*invalid|invalid.*email/i.test(raw)) {
    return 'Please enter a valid email address.';
  }
  return raw || 'Something went wrong. Please try again.';
}
