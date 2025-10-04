// src/utils/buildWhatsAppLink.ts
export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizePhone(phone);
  const text = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function normalizePhone(input: string | undefined | null): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (trimmed.startsWith('+')) return '+' + trimmed.replace(/[^\d]/g, '');
  return trimmed.replace(/[^\d]/g, '');
}
