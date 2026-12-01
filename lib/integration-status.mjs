export function getIntegrationStatus(env = process.env) {
  return {
    openai: Boolean(env.OPENAI_API_KEY),
    supabase: Boolean(
      env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ),
  };
}
