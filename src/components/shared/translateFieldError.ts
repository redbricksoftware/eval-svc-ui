import type { TFunction } from 'i18next';

/** Translate an RHF error message (which may be an i18n key OR a raw server
 *  string) for display; returns undefined when there's no message. Lives in its
 *  own module (not FieldError.tsx) so the react-refresh component-file rule
 *  stays happy — that file may only export components. */
export function translateFieldError(t: TFunction, message?: string): string | undefined {
  return message ? t(message, { defaultValue: message }) : undefined;
}
