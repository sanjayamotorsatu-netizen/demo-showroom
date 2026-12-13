import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://supabase.co';
const supabaseAnonKey = 'sb_publishable__JUaj_ZbbxuAuY6IDwSDPw_HJn_HCRd';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
