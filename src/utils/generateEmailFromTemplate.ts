// src/utils/generateEmailFromTemplate.ts
export interface FillOptions {
  subject: string;
  message: string;
}

export function generateEmailFromTemplate(
  tmpl: FillOptions,
  replacements: Record<string, string | undefined | null>
): FillOptions {
  let subject = tmpl.subject ?? '';
  let message = tmpl.message ?? '';
  for (const [placeholder, value] of Object.entries(replacements)) {
    const safe = value ?? '';
    const re = new RegExp(escapeRegExp(placeholder), 'g');
    subject = subject.replace(re, safe);
    message = message.replace(re, safe);
  }
  return { subject, message };
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
