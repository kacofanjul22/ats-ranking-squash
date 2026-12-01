/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

// Proyecto de Supabase de la ATS. Se pueden sobrescribir con variables de entorno
// (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY); la publishable key es publica por diseno.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://ibowlhauciwljbcupkvz.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_12sEqwFeiZAtUwCe7YVB4w_zZ44DzNV';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);