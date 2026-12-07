const SUPABASE_URL = 'https://zlkcfgfetggggncrmcux.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_uxavP_luyDR0OPGCwWLS5A_2W1oz8ZB';

import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 5,
    },
  },
});

export { SUPABASE_URL, SUPABASE_ANON_KEY };
