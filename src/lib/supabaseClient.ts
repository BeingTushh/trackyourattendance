

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types';

// Hardcoded Supabase credentials as requested to make the application functional.
const supabaseUrl = 'https://oyhwvbgiyxeemdjzjvcw.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im95aHd2YmdpeXhlZW1kanpqdmN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NjY0NDksImV4cCI6MjA3MDU0MjQ0OX0.ve64p61doHAv1opG7V2m04W6qUxsD-LyeUPTlbrGZv0';

/*
 * IMPORTANT SECURITY NOTE:
 * The 'anon' key is publicly accessible and safe ONLY if you have enabled Row-Level Security (RLS)
 * on your tables in the Supabase dashboard. Without RLS, this key grants broad access to your database.
 *
 * GO TO: Supabase Dashboard -> Authentication -> Policies
 * And ensure RLS is ENABLED for your 'profiles' and 'friendships' tables with appropriate policies.
 */

// Since keys are now hardcoded, Supabase is always considered configured.
export const isSupabaseConfigured = true;

export const supabase = createClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
        auth: {
            // Persist session to localStorage to keep user logged in.
            // supabase-js should handle environments where localStorage is not available.
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
        },
    }
);