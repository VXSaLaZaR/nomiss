import { supabase } from '@/lib/supabase';

export const FEEDBACK_EMAIL = 'mustafayunus216@gmail.com';

export interface FeedbackInput {
  message: string | null;
  photo: string | null;
}

export async function submitFeedback(token: string, input: FeedbackInput): Promise<void> {
  const { error } = await supabase.rpc('workspace_submit_feedback', {
    p_token: token,
    p_message: input.message,
    p_audio: null,
    p_photo: input.photo,
  });
  if (error) throw error;
}

export function openFeedbackEmail(subject: string, body: string): void {
  window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
