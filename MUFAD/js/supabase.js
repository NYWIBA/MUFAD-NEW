
"use strict";

// ================================================
// MUFAD — SUPABASE CONNECTION
// Uses the existing NYW IBA Supabase project
// ================================================

const MUFAD_SUPABASE_URL =
    "https://vcppiavxaroipxheelrl.supabase.co";

const MUFAD_SUPABASE_KEY =
    "sb_publishable_c2G9enSvn0iJT4Kzoa0gAg_TaOIkB7r";

// Make sure the Supabase library is loaded first.
if (!window.supabase) {
    throw new Error(
        "Supabase library is missing. Load the Supabase CDN before supabase.js."
    );
}

// Initialise the shared Supabase connection.
const supabaseClient = window.supabase.createClient(
    MUFAD_SUPABASE_URL,
    MUFAD_SUPABASE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);

// Make the connection available to MUFAD scripts.
window.supabaseClient = supabaseClient;

console.log("MUFAD Supabase connection initialised.");
