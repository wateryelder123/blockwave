/* Blockwave Supabase client configuration (public publishable key; protected by RLS). */
(function () {
  "use strict";

  const SUPABASE_URL = "https://vmvsfxpnkyljlgcbfues.supabase.co";
  const SUPABASE_KEY = "sb_publishable_eH8SXSkAT7EAxJyqTtzgew_5LGYjVpc";

  let client = null;
  if (window.supabase && typeof window.supabase.createClient === "function") {
    try {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
    } catch (e) {
      console.warn("Supabase init failed:", e);
    }
  }

  window.BWCloud = {
    url: SUPABASE_URL,
    client,
    enabled() { return !!client; }
  };
})();
