// @ts-nocheck

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// This function is the definitive fix. It requires ONE secret to be set in the Supabase dashboard:
// SERVICE_ROLE_KEY: Your project's service_role key.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Get credentials from environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SERVICE_ROLE_KEY'); // <-- The new required secret

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Server configuration error: Missing Supabase URL or Anon Key.');
    }
    if (!serviceRoleKey) {
      throw new Error('Server configuration error: Missing SERVICE_ROLE_KEY secret. Please add it in your Supabase project dashboard.');
    }

    const { currentPassword, newPassword, userEmail } = await req.json();

    if (!currentPassword || !newPassword || !userEmail) {
      throw new Error('Missing required fields: currentPassword, newPassword, and userEmail are required.');
    }

    // 2. Verify the user's current password is correct.
    // We create a temporary client just for this verification step.
    const verificationClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: signInError } = await verificationClient.auth.signInWithPassword({
      email: userEmail,
      password: currentPassword,
    });

    if (signInError) {
      // This is the most likely error if the user enters the wrong password.
      if (signInError.message.includes("Invalid login credentials")) {
        return new Response(JSON.stringify({ error: 'Incorrect current password.' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 401, // Unauthorized
        });
      }
      // For other potential sign-in errors, throw them to be caught by the generic handler.
      throw signInError;
    }

    if (!user) {
      throw new Error("Could not verify user identity.");
    }
    
    // 3. Create a Supabase Admin Client.
    // This client has elevated privileges to securely modify user data on the server.
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // 4. Update the user's password using the admin client.
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { password: newPassword }
    );

    if (updateError) {
      throw updateError;
    }

    return new Response(JSON.stringify({ message: 'Password updated successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: `Server error: ${error.message}` }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
