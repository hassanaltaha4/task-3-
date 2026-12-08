export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  timezone: process.env.NEXT_PUBLIC_STUDIO_TIMEZONE || "UTC",
  currency: (process.env.NEXT_PUBLIC_CURRENCY || "usd").toLowerCase(),
};

/** True when a Supabase project is connected. Otherwise the site runs in demo mode. */
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const isStripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
