const PINNED = [
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', locale: 'tr-TR' },
  { code: 'en', nativeName: 'English', englishName: 'English', locale: 'en-US' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', locale: 'ar' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', locale: 'es' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese', locale: 'zh-CN' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', locale: 'hi' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', locale: 'fr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', locale: 'de' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', locale: 'ru' },
] as const;

const MORE = [
  { code: 'af', nativeName: 'Afrikaans', englishName: 'Afrikaans', locale: 'af' },
  { code: 'am', nativeName: 'አማርኛ', englishName: 'Amharic', locale: 'am' },
  { code: 'az', nativeName: 'Azərbaycan', englishName: 'Azerbaijani', locale: 'az' },
  { code: 'bg', nativeName: 'Български', englishName: 'Bulgarian', locale: 'bg' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', locale: 'bn' },
  { code: 'ca', nativeName: 'Català', englishName: 'Catalan', locale: 'ca' },
  { code: 'cs', nativeName: 'Čeština', englishName: 'Czech', locale: 'cs' },
  { code: 'cy', nativeName: 'Cymraeg', englishName: 'Welsh', locale: 'cy' },
  { code: 'da', nativeName: 'Dansk', englishName: 'Danish', locale: 'da' },
  { code: 'el', nativeName: 'Ελληνικά', englishName: 'Greek', locale: 'el' },
  { code: 'et', nativeName: 'Eesti', englishName: 'Estonian', locale: 'et' },
  { code: 'eu', nativeName: 'Euskara', englishName: 'Basque', locale: 'eu' },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', locale: 'fa' },
  { code: 'fi', nativeName: 'Suomi', englishName: 'Finnish', locale: 'fi' },
  { code: 'fil', nativeName: 'Filipino', englishName: 'Filipino', locale: 'fil' },
  { code: 'ga', nativeName: 'Gaeilge', englishName: 'Irish', locale: 'ga' },
  { code: 'gl', nativeName: 'Galego', englishName: 'Galician', locale: 'gl' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', locale: 'gu' },
  { code: 'he', nativeName: 'עברית', englishName: 'Hebrew', locale: 'he' },
  { code: 'hr', nativeName: 'Hrvatski', englishName: 'Croatian', locale: 'hr' },
  { code: 'hu', nativeName: 'Magyar', englishName: 'Hungarian', locale: 'hu' },
  { code: 'hy', nativeName: 'Հայերեն', englishName: 'Armenian', locale: 'hy' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', locale: 'id' },
  { code: 'is', nativeName: 'Íslenska', englishName: 'Icelandic', locale: 'is' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', locale: 'it' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', locale: 'ja' },
  { code: 'ka', nativeName: 'ქართული', englishName: 'Georgian', locale: 'ka' },
  { code: 'kk', nativeName: 'Қазақ', englishName: 'Kazakh', locale: 'kk' },
  { code: 'km', nativeName: 'ភាសាខ្មែរ', englishName: 'Khmer', locale: 'km' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', locale: 'kn' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', locale: 'ko' },
  { code: 'lo', nativeName: 'ລາວ', englishName: 'Lao', locale: 'lo' },
  { code: 'lt', nativeName: 'Lietuvių', englishName: 'Lithuanian', locale: 'lt' },
  { code: 'lv', nativeName: 'Latviešu', englishName: 'Latvian', locale: 'lv' },
  { code: 'mk', nativeName: 'Македонски', englishName: 'Macedonian', locale: 'mk' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', locale: 'ml' },
  { code: 'mn', nativeName: 'Монгол', englishName: 'Mongolian', locale: 'mn' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', locale: 'mr' },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', locale: 'ms' },
  { code: 'mt', nativeName: 'Malti', englishName: 'Maltese', locale: 'mt' },
  { code: 'my', nativeName: 'မြန်မာ', englishName: 'Burmese', locale: 'my' },
  { code: 'nb', nativeName: 'Norsk', englishName: 'Norwegian', locale: 'nb' },
  { code: 'ne', nativeName: 'नेपाली', englishName: 'Nepali', locale: 'ne' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', locale: 'nl' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', locale: 'pa' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', locale: 'pl' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', locale: 'pt' },
  { code: 'ro', nativeName: 'Română', englishName: 'Romanian', locale: 'ro' },
  { code: 'si', nativeName: 'සිංහල', englishName: 'Sinhala', locale: 'si' },
  { code: 'sk', nativeName: 'Slovenčina', englishName: 'Slovak', locale: 'sk' },
  { code: 'sl', nativeName: 'Slovenščina', englishName: 'Slovenian', locale: 'sl' },
  { code: 'sq', nativeName: 'Shqip', englishName: 'Albanian', locale: 'sq' },
  { code: 'sr', nativeName: 'Српски', englishName: 'Serbian', locale: 'sr' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', locale: 'sv' },
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', locale: 'sw' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', locale: 'ta' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', locale: 'te' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', locale: 'th' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', locale: 'uk' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', locale: 'ur' },
  { code: 'uz', nativeName: 'Oʻzbek', englishName: 'Uzbek', locale: 'uz' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', locale: 'vi' },
  { code: 'zu', nativeName: 'isiZulu', englishName: 'Zulu', locale: 'zu' },
] as const;

export const LANGUAGES = [
  ...PINNED,
  ...[...MORE].sort((a, b) => a.englishName.localeCompare(b.englishName)),
];

export type Language = (typeof PINNED)[number]['code'] | (typeof MORE)[number]['code'];

const BY_CODE = new Map<string, (typeof LANGUAGES)[number]>(LANGUAGES.map((language) => [language.code, language]));

export function languageOption(code: string): (typeof LANGUAGES)[number] {
  return BY_CODE.get(code) ?? PINNED[0];
}

export function languageLocale(code: string): string {
  return languageOption(code).locale;
}

function fold(value: string): string {
  return value
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function filterLanguages(query: string): Array<(typeof LANGUAGES)[number]> {
  const needle = fold(query.trim());
  if (!needle) return [...LANGUAGES];
  return LANGUAGES.filter((language) => {
    const haystack = fold(`${language.nativeName} ${language.englishName} ${language.code}`);
    return haystack.includes(needle);
  });
}
