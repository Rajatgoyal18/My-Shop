import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Without Supabase keys the app runs in "demo mode":
// sample data, saved only in this browser (for local testing).
export const isDemo = !url || !key

export const supabase = isDemo ? null : createClient(url, key)
