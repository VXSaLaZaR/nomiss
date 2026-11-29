import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { createSpeechRecognition, parseSpokenItem, speechLocale, type SpeechRecognitionLike, type SpokenItem } from '@/lib/voiceInput';
import { useLanguage } from '@/i18n/useLanguage';

interface VoiceInputButtonProps {
  onTranscript?: (transcript: string) => void;
  onFields?: (item: SpokenItem) => void;
  onListeningChange: (listening: boolean) => void;
  onAlert?: (key: 'voiceNotHeard' | 'voiceUnsupported' | null) => void;
}

function fullTranscript(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  const parts: string[] = [];
  for (let index = 0; index < results.length; index += 1) {
    const text = results[index]?.[0]?.transcript?.trim();
    if (text) parts.push(text);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function speechEngineAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const speechWindow = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
}

export function VoiceInputButton({ onTranscript, onFields, onListeningChange, onAlert }: VoiceInputButtonProps) {
  const { t, language } = useLanguage();
  const [hasWebEngine] = useState(speechEngineAvailable);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionRef = useRef(0);
  const listeningRef = useRef(false);
  const userStopRef = useRef(false);
  const heardRef = useRef('');
  const transcriptRef = useRef(onTranscript);
  const fieldsRef = useRef(onFields);
  const labelsRef = useRef(t.units);
  const listeningChangeRef = useRef(onListeningChange);
  const alertRef = useRef(onAlert);
  transcriptRef.current = onTranscript;
  fieldsRef.current = onFields;
  labelsRef.current = t.units;
  listeningChangeRef.current = onListeningChange;
  alertRef.current = onAlert;

  const updateListening = (value: boolean) => {
    listeningRef.current = value;
    setListening(value);
    listeningChangeRef.current(value);
  };

  const publish = (transcript: string) => {
    const text = transcript.replace(/\s+/g, ' ').trim();
    if (!text) return;
    heardRef.current = text;
    if (fieldsRef.current) fieldsRef.current(parseSpokenItem(text, labelsRef.current));
    else transcriptRef.current?.(text);
  };

  const reportSilence = () => {
    if (userStopRef.current || heardRef.current.trim()) return;
    alertRef.current?.('voiceNotHeard');
  };

  useEffect(() => {
    return () => {
      sessionRef.current = 0;
      try {
        recognitionRef.current?.abort();
      } catch {
        // The recognizer is already stopped.
      }
    };
  }, []);

  const endSession = (id: number) => {
    if (sessionRef.current !== id) return;
    sessionRef.current = 0;
    const text = heardRef.current.trim();
    updateListening(false);
    if (text) publish(text);
    else reportSilence();
  };

  const start = () => {
    if (listeningRef.current) return;
    userStopRef.current = false;
    heardRef.current = '';
    alertRef.current?.(null);
    try {
      recognitionRef.current?.abort();
    } catch {
      // The previous recognizer is already stopped.
    }
    const recognition = createSpeechRecognition();
    if (!recognition) {
      alertRef.current?.('voiceUnsupported');
      return;
    }
    const id = sessionRef.current + 1;
    sessionRef.current = id;
    recognition.lang = speechLocale(language);
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      if (sessionRef.current !== id) return;
      const transcript = fullTranscript(event.results);
      if (transcript) publish(transcript);
    };
    recognition.onerror = (event) => {
      if (event.error === 'aborted' || event.error === 'not-allowed') {
        if (sessionRef.current === id) {
          sessionRef.current = 0;
          updateListening(false);
          if (event.error === 'not-allowed' && !userStopRef.current) alertRef.current?.('voiceUnsupported');
        }
        return;
      }
      endSession(id);
    };
    recognition.onend = () => {
      endSession(id);
    };
    recognitionRef.current = recognition;
    updateListening(true);
    try {
      recognition.start();
    } catch {
      sessionRef.current = 0;
      updateListening(false);
      alertRef.current?.(hasWebEngine ? 'voiceNotHeard' : 'voiceUnsupported');
    }
  };

  const stop = () => {
    userStopRef.current = true;
    sessionRef.current = 0;
    updateListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      updateListening(false);
    }
  };

  const label = listening ? t.voiceStop : hasWebEngine ? t.voiceStart : t.voiceUnsupported;

  return (
    <button
      type="button"
      onClick={() => {
        if (listeningRef.current) stop();
        else start();
      }}
      aria-label={label}
      aria-pressed={listening}
      title={label}
      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 sm:h-[50px] sm:w-[50px] ${
        listening
          ? 'border-accent bg-accent text-accent-ink shadow-lg shadow-accent/30'
          : 'border-line/70 bg-surface/70 text-accent hover:bg-ink/5'
      }`}
    >
      {listening && <span className="absolute inset-0 animate-ping rounded-2xl bg-accent/40" aria-hidden="true" />}
      {hasWebEngine ? <Mic className="relative h-5 w-5" aria-hidden="true" /> : <MicOff className="relative h-5 w-5" aria-hidden="true" />}
    </button>
  );
}
