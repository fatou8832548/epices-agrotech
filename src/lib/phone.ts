/** Domaine de l'email technique associé à un numéro (voir l'Edge Function `phone-register`). */
export const PHONE_EMAIL_DOMAIN = 'tel.epices-agrotech.app';

/** Chiffres uniquement ; un numéro sénégalais à 9 chiffres (7x xxx xx xx) reçoit l'indicatif 221. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[^0-9]/g, '');
  if (input.trim().startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9 && digits.startsWith('7')) digits = '221' + digits;
  return /^[0-9]{8,15}$/.test(digits) ? digits : null;
}

export const phoneToEmail = (phone: string) => `${phone}@${PHONE_EMAIL_DOMAIN}`;

/** 221771234567 → +221 77 123 45 67 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (phone.startsWith('221') && phone.length === 12) {
    const n = phone.slice(3);
    return `+221 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5, 7)} ${n.slice(7)}`;
  }
  return `+${phone}`;
}
