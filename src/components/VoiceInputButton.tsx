import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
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

function bestMatch(matches: string[] | undefined): string {
  let best = '';
  for (const match of matches ?? []) {
    const text = match.replace(/\s+/g, ' ').trim();
    if (text.length > best.length) best = text;
  }
  return best;
}

type NativeSink = {
  token: number;
  open: boolean;
  stopSeen: boolean;
  done: boolean;
  last: string;
  publish: (transcript: string) => void;
  finish: () => void;
};

let nativeWired = false;
let nativeToken = 0;
let nativeSink: NativeSink | null = null;

function wireNativeSpeech() {
  if (nativeWired) return;
  nativeWired = true;
  void SpeechRecognition.addListener('partialResults', (data) => {
    const sink = nativeSink;
    if (!sink || sink.done) {
      const transcript = bestMatch(data.matches);
      if (transcript && sink?.done) sink.publish(transcript);
      return;
    }
    const transcript = bestMatch(data.matches);
    if (!transcript) return;
    sink.last = transcript;
    sink.publish(transcript);
  });
  void SpeechRecognition.addListener('listeningState', (data) => {
    const sink = nativeSink;
    if (!sink || sink.done) return;
    if (data.status === 'started') return;
    if (!sink.open) {
      sink.stopSeen = true;
      return;
    }
    sink.finish();
  });
}

export function VoiceInputButton({ onTranscript, onFields, onListeningChange, onAlert }: VoiceInputButtonProps) {
  const { t, language } = useLanguage();
  const native = Capacitor.isNativePlatform();
  const [hasWebEngine] = useState(() => {
    if (typeof window === 'undefined') return false;
    const speechWindow = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
  });
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionRef = useRef(0);
  const listeningRef = useRef(false);
  const userStopRef = useRef(false);
  const heardRef = useRef('');
  const tokenRef = useRef(0);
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
    if (native) wireNativeSpeech();
    return () => {
      if (nativeSink?.token === tokenRef.current) nativeSink = null;
      sessionRef.current = 0;
      try {
        recognitionRef.current?.abort();
      } catch {
        // The recognizer is already stopped.
      }
    };
  }, [native]);

  const endWeb = (id: number) => {
    if (sessionRef.current !== id) return;
    sessionRef.current = 0;
    const text = heardRef.current.trim();
    updateListening(false);
    if (text) publish(text);
    else reportSilence();
  };

  const startNative = async (): Promise<boolean> => {
    try {
      const permission = await SpeechRecognition.requestPermissions();
      if (permission.speechRecognition !== 'granted') return false;
      const availability = await SpeechRecognition.available();
      if (!availability.available) return false;
    } catch {
      return false;
    }
    if (userStopRef.current) return false;

    const token = ++nativeToken;
    tokenRef.current = token;
    const sink: NativeSink = {
      token,
      open: false,
      stopSeen: false,
      done: false,
      last: '',
      publish,
      finish: () => {
        if (nativeSink?.token !== token || sink.done) return;
        sink.done = true;
        const text = sink.last.trim();
        updateListening(false);
        if (text) publish(text);
        else reportSilence();
      },
    };
    nativeSink = sink;
    try {
      await SpeechRecognition.start({
        language: speechLocale(language),
        maxResults: 5,
        partialResults: true,
        popup: false,
      });
    } catch {
      if (nativeSink?.token === token) nativeSink = null;
      void SpeechRecognition.stop().catch(() => {});
      return false;
    }
    if (nativeSink?.token !== token || userStopRef.current) return true;
    sink.open = true;
    if (sink.stopSeen) sink.finish();
    return true;
  };

  const startWeb = (): boolean => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // The previous recognizer is already stopped.
    }
    const recognition = createSpeechRecognition();
    if (!recognition) return false;
    const id = sessionRef.current + 1;
    sessionRef.current = id;
    heardRef.current = '';
    recognition.lang = speechLocale(language);
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      if (sessionRef.current !== id) return;
      const transcript = fullTranscript(event.results);
      if (transcript) publish(transcript);
    };
    recognition.onerror = () => {
      endWeb(id);
    };
    recognition.onend = () => {
      endWeb(id);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      sessionRef.current = 0;
      return false;
    }
    return true;
  };

  const start = async () => {
    if (listeningRef.current) return;
    userStopRef.current = false;
    heardRef.current = '';
    alertRef.current?.(null);
    updateListening(true);
    try {
      if (native) {
        const nativeStarted = await startNative();
        if (nativeStarted || userStopRef.current || !listeningRef.current) return;
      }
      if (userStopRef.current || !listeningRef.current) return;
      if (startWeb()) return;
      updateListening(false);
      alertRef.current?.(hasWebEngine || native ? 'voiceNotHeard' : 'voiceUnsupported');
    } catch {
      sessionRef.current = 0;
      updateListening(false);
      if (!userStopRef.current) alertRef.current?.('voiceNotHeard');
    }
  };

  const stop = () => {
    userStopRef.current = true;
    sessionRef.current = 0;
    if (nativeSink?.token === tokenRef.current) nativeSink = null;
    updateListening(false);
    if (native) void SpeechRecognition.stop().catch(() => {});
    try {
      recognitionRef.current?.stop();
    } catch {
      updateListening(false);
    }
  };

  const label = listening ? t.voiceStop : hasWebEngine || native ? t.voiceStart : t.voiceUnsupported;

  return (
    <button
      type="button"
      onClick={() => {
        if (listeningRef.current) stop();
        else void start();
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
      {hasWebEngine || native ? <Mic className="relative h-5 w-5" aria-hidden="true" /> : <MicOff className="relative h-5 w-5" aria-hidden="true" />}
    </button>
  );
}
