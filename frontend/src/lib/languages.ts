export const INDIC_LANGUAGE_NAMES: Record<string, string> = {
  tel_Telu: 'Telugu',
  hin_Deva: 'Hindi',
  tam_Taml: 'Tamil',
  kan_Knda: 'Kannada',
  mal_Mlym: 'Malayalam',
  ben_Beng: 'Bengali',
  guj_Gujr: 'Gujarati',
  pan_Guru: 'Punjabi',
  ori_Orya: 'Odia',
  urd_Arab: 'Urdu',
  mar_Deva: 'Marathi',
  eng_Latn: 'English',
};

export function getLanguageName(code?: string | null): string {
  if (!code) return 'Indic';
  if (INDIC_LANGUAGE_NAMES[code]) return INDIC_LANGUAGE_NAMES[code];
  // If e.g. "te" or "Telugu"
  const lower = code.toLowerCase();
  if (lower.startsWith('te')) return 'Telugu';
  if (lower.startsWith('hi')) return 'Hindi';
  if (lower.startsWith('ta')) return 'Tamil';
  if (lower.startsWith('kn')) return 'Kannada';
  if (lower.startsWith('ml')) return 'Malayalam';
  if (lower.startsWith('bn')) return 'Bengali';
  if (lower.startsWith('gu')) return 'Gujarati';
  if (lower.startsWith('pa')) return 'Punjabi';
  if (lower.startsWith('or')) return 'Odia';
  if (lower.startsWith('ur')) return 'Urdu';
  if (lower.startsWith('mr')) return 'Marathi';
  if (lower.startsWith('en')) return 'English';
  return code;
}
