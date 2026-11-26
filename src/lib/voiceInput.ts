import { languageLocale } from '@/i18n/languages';
import type { Unit } from '@/lib/missingItems';

const UNIT_IDS: readonly Unit[] = ['piece', 'case', 'kilogram'];

export interface SpokenItem {
  name: string;
  quantity: number | null;
  unit: Unit | null;
}

interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export interface SpeechErrorEvent {
  error?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const SPEECH_REGION: Record<string, string> = {
  af: 'af-ZA', am: 'am-ET', ar: 'ar-SA', az: 'az-AZ', bg: 'bg-BG', bn: 'bn-BD', ca: 'ca-ES',
  cs: 'cs-CZ', cy: 'cy-GB', da: 'da-DK', de: 'de-DE', el: 'el-GR', es: 'es-ES', et: 'et-EE',
  eu: 'eu-ES', fa: 'fa-IR', fi: 'fi-FI', fil: 'fil-PH', fr: 'fr-FR', ga: 'ga-IE', gl: 'gl-ES',
  gu: 'gu-IN', he: 'he-IL', hi: 'hi-IN', hr: 'hr-HR', hu: 'hu-HU', hy: 'hy-AM', id: 'id-ID',
  is: 'is-IS', it: 'it-IT', ja: 'ja-JP', ka: 'ka-GE', kk: 'kk-KZ', km: 'km-KH', kn: 'kn-IN',
  ko: 'ko-KR', lo: 'lo-LA', lt: 'lt-LT', lv: 'lv-LV', mk: 'mk-MK', ml: 'ml-IN', mn: 'mn-MN',
  mr: 'mr-IN', ms: 'ms-MY', mt: 'mt-MT', my: 'my-MM', nb: 'nb-NO', ne: 'ne-NP', nl: 'nl-NL',
  pa: 'pa-IN', pl: 'pl-PL', pt: 'pt-PT', ro: 'ro-RO', ru: 'ru-RU', si: 'si-LK', sk: 'sk-SK',
  sl: 'sl-SI', sq: 'sq-AL', sr: 'sr-RS', sv: 'sv-SE', sw: 'sw-KE', ta: 'ta-IN', te: 'te-IN',
  th: 'th-TH', uk: 'uk-UA', ur: 'ur-PK', uz: 'uz-UZ', vi: 'vi-VN', zu: 'zu-ZA',
};

export function speechLocale(language: string): string {
  const locale = languageLocale(language);
  if (locale.includes('-')) return locale;
  return SPEECH_REGION[locale] ?? locale;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  return Constructor ? new Constructor() : null;
}

const NUMBER_WORDS: Record<string, number> = {
  bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9,
  on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90, yuz: 100,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  deux: 2, trois: 3, quatre: 4, cinq: 5, dix: 10,
  ein: 1, zwei: 2, drei: 3, vier: 4, funf: 5, zehn: 10,
};

const UNIT_WORDS: Record<string, Unit> = {
  adet: 'piece', aded: 'piece', tane: 'piece', piece: 'piece', pieces: 'piece', pcs: 'piece', pc: 'piece',
  sise: 'piece', bottle: 'piece', bottles: 'piece', unidad: 'piece', pieza: 'piece', stueck: 'piece', stuck: 'piece',
  koli: 'case', kutu: 'case', karton: 'case', kasa: 'case', paket: 'case', package: 'case', pack: 'case',
  case: 'case', cases: 'case', box: 'case', boxes: 'case', carton: 'case', cartons: 'case', caja: 'case',
  kg: 'kilogram', kilo: 'kilogram', kilos: 'kilogram', kilogram: 'kilogram', kilograms: 'kilogram',
  kilogramo: 'kilogram', kilogramm: 'kilogram',
};

const FILLER = new Set(['lutfen', 'please', 'abi', 've', 'and', 'ile', 'with', 'icin', 'of', 'the', 'a']);

const UNIT_SUFFIXES = ['leri', 'ları', 'ler', 'lar', 'yi', 'yı', 'yu', 'yü', 'si', 'sı', 'su', 'sü', 'i', 'ı', 'u', 'ü'];

type Token =
  | { kind: 'number'; value: number }
  | { kind: 'unit'; unit: Unit }
  | { kind: 'word'; text: string };

function fold(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalize(word: string): string {
  return fold(word).replace(/[.;:!?'"]/g, '');
}

function unitFromWord(word: string): Unit | null {
  if (word in UNIT_WORDS) return UNIT_WORDS[word];
  for (const suffix of UNIT_SUFFIXES) {
    if (word.length <= suffix.length + 2 || !word.endsWith(suffix)) continue;
    const stem = word.slice(0, -suffix.length);
    if (stem in UNIT_WORDS) return UNIT_WORDS[stem];
  }
  return null;
}

function numericValue(raw: string): number | null {
  const numeric = raw.trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(numeric)) return null;
  const rounded = Math.round(Number(numeric));
  return rounded >= 1 ? rounded : null;
}

function classify(raw: string): Token {
  const compact = raw.trim().replace(/[;:!?'"]/g, '');
  const digits = numericValue(compact);
  if (digits !== null) return { kind: 'number', value: digits };
  const word = normalize(compact);
  if (word in NUMBER_WORDS) return { kind: 'number', value: NUMBER_WORDS[word] };
  const unit = unitFromWord(word);
  if (unit) return { kind: 'unit', unit };
  if (FILLER.has(word)) return { kind: 'word', text: '' };
  return { kind: 'word', text: raw.replace(/[.,;:!?]+$/, '') };
}

function expandGlued(rawWords: string[]): Token[] {
  const tokens: Token[] = [];
  for (const raw of rawWords) {
    const word = normalize(raw);
    const glued = word.match(/^(\d+)([a-z]+)$/);
    const unit = glued ? unitFromWord(glued[2]) : null;
    if (glued && unit) {
      tokens.push({ kind: 'number', value: Number(glued[1]) }, { kind: 'unit', unit });
      continue;
    }
    tokens.push(classify(raw));
  }
  return tokens;
}

function mergeNumberRuns(tokens: Token[]): Token[] {
  const merged: Token[] = [];
  let run: number | null = null;

  const flush = () => {
    if (run !== null) merged.push({ kind: 'number', value: run });
    run = null;
  };

  for (const token of tokens) {
    if (token.kind !== 'number') {
      flush();
      merged.push(token);
      continue;
    }
    if (run === null) {
      run = token.value;
    } else if (token.value === 100) {
      run = (run || 1) * 100;
    } else {
      run += token.value;
    }
  }
  flush();
  return merged;
}

function isGramWord(token: Token | undefined): boolean {
  return token?.kind === 'word' && /^grams?$/.test(normalize(token.text));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function takeLabelUnit(transcript: string, labels?: Partial<Record<Unit, string>>): { text: string; unit: Unit | null } {
  if (!labels) return { text: transcript, unit: null };
  const phrases = UNIT_IDS.flatMap((unit) => {
    const label = labels[unit]?.trim();
    return label ? [{ unit, label }] : [];
  }).sort((left, right) => right.label.length - left.label.length);

  let unit: Unit | null = null;
  let bestAt = -1;
  for (const phrase of phrases) {
    const pattern = new RegExp(`(^|\\s)${escapeRegExp(phrase.label)}(?=\\s|$)`, 'giu');
    for (const match of transcript.matchAll(pattern)) {
      const at = (match.index ?? 0) + (match[1]?.length ?? 0);
      if (at >= bestAt) {
        bestAt = at;
        unit = phrase.unit;
      }
    }
  }
  let text = transcript;
  for (const phrase of phrases) {
    text = text.replace(new RegExp(`(^|\\s)${escapeRegExp(phrase.label)}(?=\\s|$)`, 'giu'), ' ');
  }
  return { text, unit };
}

export function mergeSpeech(previous: string, next: string): string {
  const current = previous.trim();
  const incoming = next.trim();
  if (!current) return incoming;
  if (!incoming) return current;
  const currentFold = fold(current);
  const incomingFold = fold(incoming);
  if (incomingFold.startsWith(currentFold) || currentFold.startsWith(incomingFold)) {
    return incoming.length >= current.length ? incoming : current;
  }
  if (currentFold.endsWith(incomingFold) || incomingFold.endsWith(currentFold)) {
    return incoming.length >= current.length ? incoming : current;
  }
  return `${current} ${incoming}`.replace(/\s+/g, ' ').trim();
}

export function joinUtterance(parts: string[]): string {
  const clean = parts.map((part) => part.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (clean.length === 0) return '';
  return clean.reduce((previous, part) => mergeSpeech(previous, part));
}

export function preferTranscript(options: string[], labels?: Partial<Record<Unit, string>>): string {
  let best = '';
  let bestScore = -1;
  for (const option of options) {
    const text = option.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const parsed = parseSpokenItem(text, labels);
    let score = text.length;
    if (parsed.name) score += 40;
    if (parsed.quantity !== null) score += 25;
    if (parsed.unit) score += 15;
    if (score > bestScore) {
      bestScore = score;
      best = text;
    }
  }
  return best;
}

export function parseSpokenItem(transcript: string, labels?: Partial<Record<Unit, string>>): SpokenItem {
  const labeled = takeLabelUnit(transcript, labels);
  const words = labeled.text.trim().split(/\s+/).filter(Boolean);
  const tokens = mergeNumberRuns(expandGlued(words));

  let quantity: number | null = null;
  let unit: Unit | null = labeled.unit;
  const nameParts: string[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.kind === 'number' && quantity === null) quantity = token.value;
    else if (token.kind === 'unit') {
      unit = token.unit;
      if (token.unit === 'kilogram' && isGramWord(tokens[index + 1])) index += 1;
    } else if (token.kind === 'word' && token.text.trim()) nameParts.push(token.text);
  }

  const joined = nameParts.join(' ').trim();
  const name = joined ? joined.charAt(0).toLocaleUpperCase('tr-TR') + joined.slice(1) : '';
  return { name, quantity, unit };
}

export function applySpokenItem(
  parsed: SpokenItem,
  apply: { name: (value: string) => void; quantity: (value: string) => void; unit: (value: Unit) => void },
): boolean {
  const name = parsed.name.trim();
  const quantity = parsed.quantity !== null && parsed.quantity >= 1 ? parsed.quantity : null;
  if (!name && quantity === null && !parsed.unit) return false;
  if (name) apply.name(name);
  if (quantity !== null) apply.quantity(String(quantity));
  else if (name) apply.quantity('1');
  if (parsed.unit) apply.unit(parsed.unit);
  else if (name) apply.unit('piece');
  return true;
}
