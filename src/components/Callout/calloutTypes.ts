export type CalloutTone = 'note' | 'tip' | 'success' | 'question' | 'warning' | 'danger' | 'example' | 'quote';

/** Obsidian callout names and aliases mapped to the tones we style. */
const ALIASES: Record<string, CalloutTone> = {
  note: 'note',
  info: 'note',
  todo: 'note',
  abstract: 'note',
  summary: 'note',
  tldr: 'note',
  tip: 'tip',
  hint: 'tip',
  important: 'tip',
  success: 'success',
  check: 'success',
  done: 'success',
  question: 'question',
  help: 'question',
  faq: 'question',
  warning: 'warning',
  caution: 'warning',
  attention: 'warning',
  danger: 'danger',
  error: 'danger',
  failure: 'danger',
  fail: 'danger',
  missing: 'danger',
  bug: 'danger',
  example: 'example',
  quote: 'quote',
  cite: 'quote',
};

export function calloutTone(type: string): CalloutTone {
  return ALIASES[type.toLowerCase()] ?? 'note';
}

/** Default title: the type name, capitalized ("tip" → "Tip"). */
export function defaultCalloutTitle(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
}
