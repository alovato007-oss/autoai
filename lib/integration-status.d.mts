export type IntegrationEnvironment = {
  OPENAI_API_KEY?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
};

export function getIntegrationStatus(env?: IntegrationEnvironment): {
  openai: boolean;
  supabase: boolean;
};
