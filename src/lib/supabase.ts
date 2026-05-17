import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Contact = {
  id: number
  agency_id: string
  name: string
  email: string
  message: string
  status: 'new' | 'contacted' | 'discarded'
  created_at: string
}

export type Agency = {
  id: string
  slug: string
  name: string
}
