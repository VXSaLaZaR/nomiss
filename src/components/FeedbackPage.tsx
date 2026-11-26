import { useRef, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { PhotoPicker } from '@/components/PhotoPicker';
import { VoiceInputButton } from '@/components/VoiceInputButton';
import { useAlert } from '@/i18n/useAlert';
import { openFeedbackEmail, submitFeedback } from '@/lib/feedback';

const MESSAGE_MAX_LENGTH = 2000;

interface FeedbackPageProps {
  token: string;
}

export function FeedbackPage({ token }: FeedbackPageProps) {
  const { t, error, setError } = useAlert();
  const [message, setMessage] = useState('');
  const messageRef = useRef(message);
  const spokenBaseRef = useRef('');
  messageRef.current = message;
  const [photo, setPhoto] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const trimmed = message.trim();
    if (!trimmed) {
      setSent(false);
      setError('feedbackEmpty');
      return;
    }
    setSending(true);
    setError(null);
    setSent(false);
    try {
      await submitFeedback(token, { message: trimmed, photo });
      openFeedbackEmail(t.feedbackEmailSubject, trimmed);
      setMessage('');
      setPhoto(null);
      setSent(true);
    } catch {
      setError('feedbackError');
    } finally {
      setSending(false);
    }
  };

  const appendTranscript = (transcript: string) => {
    const spoken = transcript.trim();
    const base = spokenBaseRef.current.trim();
    setMessage(base && spoken ? `${base} ${spoken}` : spoken || base);
    setSent(false);
  };

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 px-1">
        <h2 className="text-base font-semibold leading-tight text-ink">{t.feedbackTitle}</h2>
        <p className="page-subtitle mt-0.5 truncate text-xs text-muted">{t.feedbackSubtitle}</p>
      </header>

      <form onSubmit={handleSubmit} className="glass-card mt-2 shrink-0 space-y-3 overflow-hidden p-3 sm:p-4">
        <div className="flex items-start gap-2">
          <textarea
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setSent(false);
            }}
            maxLength={MESSAGE_MAX_LENGTH}
            rows={2}
            aria-label={t.feedbackPlaceholder}
            placeholder={t.feedbackPlaceholder}
            className="field max-h-24 min-h-0 min-w-0 flex-1 resize-none leading-relaxed"
          />
          <VoiceInputButton
            onTranscript={appendTranscript}
            onAlert={setError}
            onListeningChange={(active) => {
              if (active) spokenBaseRef.current = messageRef.current;
              setDictating(active);
            }}
          />
        </div>
        {dictating && <p className="animate-fade-in text-xs text-accent">{t.voiceListening}</p>}
        {!dictating && error === t.voiceNotHeard && (
          <p role="status" className="animate-fade-in text-xs text-danger">{error}</p>
        )}

        <PhotoPicker photo={photo} onChange={setPhoto} onError={setError} />

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        {sent && (
          <p role="status" className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success/15 px-4 py-3 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t.feedbackSuccess}
          </p>
        )}

        <button type="submit" disabled={sending || dictating} className="btn-primary w-full">
          <Send className="h-4 w-4" aria-hidden="true" />
          {sending ? t.feedbackSending : t.feedbackSubmit}
        </button>
      </form>
    </section>
  );
}
