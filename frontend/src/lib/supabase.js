import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Agar Supabase keys set nahi hain to app "demo mode" mein chalti hai:
// data sirf isi browser mein save hota hai (testing ke liye).
export const isDemo = !url || !key

export const supabase = isDemo ? null : createClient(url, key)
