// Minimal Database type for Supabase client typing.
// For a full generated schema, run: `npx supabase gen types typescript`
export type Json = string | number | boolean | null | { [k: string]: Json } | Json[]
export type Database = { public: { Tables: Record<string, unknown>; Views: Record<string, unknown>; Functions: Record<string, unknown> } }
