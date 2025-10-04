// src/utils/whatsapp.ts
export function buildWhatsAppMessage({
  type, subject, body,
}: { type: string; subject: string; body: string; }) {
  const lines = [];
  if (subject) lines.push(`*${subject}*`);
  if (type)    lines.push(`_${type}_`);
  if (body)    lines.push(body);
  return lines.join('\n\n').trim();
}

export function buildWhatsAppLink(rawPhone: string, text: string) {
  const phone = (rawPhone || '').replace(/\D/g, '');
  const url = new URL('https://wa.me/' + phone);
  url.searchParams.set('text', text);
  return url.toString();
}

export function sendWhatsAppMessage({ phone, message, link }: { phone: string; message: string; link?: string }) {
  const href = link || buildWhatsAppLink(phone, message);
  window.open(href, '_blank');
}
