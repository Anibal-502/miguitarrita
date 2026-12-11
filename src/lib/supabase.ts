import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Proyecto MiGui. La clave publicable es apta para el navegador: los datos los
// protege RLS. Nunca pongas aquí una service_role ni una secret key.
const DEFAULT_URL = 'https://xglckjtpmiivholudqon.supabase.co'
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_qOlnv1ODjoLYqM7EY2pu6Q_ZxlzdT8O'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_PUBLISHABLE_KEY

/** Cliente de Supabase, o `null` si no hay proyecto configurado. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
