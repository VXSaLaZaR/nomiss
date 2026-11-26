import { createLocalClient } from '@/lib/localBackend';

export interface AppSession {
  user: {
    id: string;
    email?: string | null;
  };
}

export const supabase = createLocalClient();
