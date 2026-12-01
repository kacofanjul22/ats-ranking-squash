import { createClient } from '@supabase/supabase-js';

// Tu URL se genera directamente con tu Project ID de la captura
const SUPABASE_URL = "https://gtncfigfudgjpicjerkj.supabase.co";

// Recordá hacer clic en el iconito de "Copiar" al lado de tu Publishable Key (la que empieza con sb_publishable_)
const SUPABASE_ANON_KEY = "sb_publishable_lmawVnT8FWyYWZ8NiLMUZQ_gX8IE8w5"; 

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);