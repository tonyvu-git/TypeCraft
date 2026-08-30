export type InputProbeStatus = 'idle' | 'checking' | 'passed' | 'blocked';

const NON_ASCII_PATTERN = /[^\x20-\x7E]/;
const IME_KEYS = new Set(['Process', 'Dead', 'Unidentified']);

export function evaluateEnglishInputProbe(value: string): InputProbeStatus {
  if (!value) return 'idle';
  if (NON_ASCII_PATTERN.test(value)) return 'blocked';

  const normalized = value.toLowerCase();
  if (normalized === 'd') return 'checking';
  if (normalized === 'dd') return 'passed';
  return 'blocked';
}

export function isInputMethodInterference(event: KeyboardEvent): boolean {
  return event.isComposing
    || IME_KEYS.has(event.key)
    || (event.key.length === 1 && NON_ASCII_PATTERN.test(event.key));
}
