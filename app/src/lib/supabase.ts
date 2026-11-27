import { createClient } from '@supabase/supabase-js'

/**
 * Publishable (anon) credentials only. Row-level security protects all user
 * data; the service-role key must never appear in the client bundle.
 */
export const SUPABASE_URL = 'https://lyawtqcgaphygcapkjgi.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_pGAEDTRHhRZX6bdRwZCLNQ_te1ft5cl'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
