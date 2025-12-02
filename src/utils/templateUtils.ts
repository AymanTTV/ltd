// src/utils/templateUtils.ts
import { format } from 'date-fns';

type AnyObj = Record<string, any>;

/* ───────── helpers ───────── */
const asText = (v: any): string => {
  if (v == null) return '';
  if (typeof v === 'number') return String(v);
  if (typeof v !== 'string') return String(v ?? '');
  return v;
};

const toDate = (d: any): Date | null => {
  if (!d) return null;
  if (typeof d?.toDate === 'function') return d.toDate();
  const t = new Date(d);
  return isNaN(+t) ? null : t;
};

export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* ───────── placeholder filling ─────────
   Keep UNBRACKETED keys in the context; replace [Key] in text.
   We also support Somali/English aliases for "Name".
*/
const NAME_ALIAS_KEYS = [
  'Name',
  'Walaal Magaca',
  'Brother/Sister Name',
  'Magaca',
  'Magaca Buuxa',              // NEW: Somali “Full Name”
];

const SAFE_PLAIN_KEYS = [
  'Name',
  'Deadline Date',
  'Amount',
  'Ref',
  'Reference',
  'Full Name of Contributor',
  'Magaca Buuxa',              // allow unbracketed safe replacement if present
  'Date of Payment',
  'Payment Method',
  'Year',
  'Badge Number',
];

function expandContext(base: Record<string, string>) {
  const ctx: Record<string, string> = { ...base };

  /** alias helper: set each key to a value if not present */
  const alias = (value: string | undefined, keys: string[]) => {
    if (!value) return;
    keys.forEach(k => { if (!(k in ctx)) ctx[k] = value; });
  };

  // Name (Somali + English variants) — canonical is "Name"
  const nameSrc =
    ctx['Name'] ??
    ctx['Walaal Magaca'] ??
    ctx['Brother/Sister Name'] ??
    ctx['Magaca'] ??
    ctx['Magaca Buuxa'];
  alias(nameSrc, NAME_ALIAS_KEYS);

  // Common tokens
  alias(ctx['Deadline Date'], ['Deadline Date']);
  alias(ctx['Amount'], ['Amount']);

  const reference = ctx['Ref'] ?? ctx['Reference'];
  alias(reference, ['Ref', 'Reference']);

  const contributor =
    ctx['Full Name of Contributor'] ??
    ctx['Magaca Buuxa'] ??               // map contributor to Somali key too
    nameSrc;
  alias(contributor, ['Full Name of Contributor', 'Magaca Buuxa']);

  alias(ctx['Payment Method'], ['Payment Method']);
  alias(ctx['Date of Payment'], ['Date of Payment']);
  alias(ctx['Year'], ['Year']);
  alias(ctx['Badge Number'], ['Badge Number']);

  // Today token (DD/MM/YYYY) – if not provided, default to today
  if (!ctx['DD/MM/YYYY']) {
    ctx['DD/MM/YYYY'] = format(new Date(), 'dd/MM/yyyy');
  }

  return ctx;
}

export function fillPlaceholders(input: string, context: Record<string, string>) {
  if (!input) return input;
  const ctx = expandContext(context);
  let out = input;

  // 0) Special case: templates like "[Brother/Sister Ayman …]" -> just "Ayman …"
  out = out.replace(/\[Brother\/Sister\s+([^\]]+)\]/gi, (_m, name) => asText(name));

  // 1) Replace bracketed aliases for Name first so “Brother/Sister ” never shows
  for (const k of NAME_ALIAS_KEYS) {
    const re = new RegExp(`\\[${escapeRegExp(k)}\\]`, 'gi');
    out = out.replace(re, asText(ctx['Name'] ?? ''));
  }

  // 2) Replace other bracketed tokens using unbracketed keys in ctx
  Object.entries(ctx).forEach(([k, v]) => {
    if (NAME_ALIAS_KEYS.includes(k)) return; // already handled
    const re = new RegExp(`\\[${escapeRegExp(k)}\\]`, 'g');
    out = out.replace(re, asText(v));
  });

  // 3) Replace literal "DD/MM/YYYY" text (very common in your docs)
  if (ctx['DD/MM/YYYY']) {
    out = out.replace(/\bDD\/MM\/YYYY\b/g, asText(ctx['DD/MM/YYYY']));
  }

  // 4) Safe exact-text (unbracketed) replacements for a small whitelist
  SAFE_PLAIN_KEYS.forEach((k) => {
    if (!(k in ctx)) return;
    const re = new RegExp(`(^|[^\\w])(${escapeRegExp(k)})(?=$|[^\\w])`, 'g');
    out = out.replace(re, (_m, pre) => `${pre}${asText(ctx[k])}`);
  });

  // 5) Guard: if plain "Brother/Sister " remains before the resolved name, strip it
  if (ctx['Name']) {
    const n = escapeRegExp(ctx['Name']);
    out = out.replace(new RegExp(`Brother\\/Sister\\s+${n}`, 'gi'), ctx['Name']);
  }

  return out;
}

/* ───────── finance context ───────── */
export function buildFinanceContext(fin: AnyObj | undefined, cust?: AnyObj) {
  if (!fin) return {};

  const safe = (v: any) => (v == null ? '' : String(v));

  // Amount (fallback to 100 if absent to avoid empty strings)
  const amountNum = Number(fin.amount ?? fin.total ?? fin.paid ?? 100);
  const amount = isFinite(amountNum) ? `£${amountNum.toFixed(2)}` : '';

  // Dates
  const paidAt = toDate(fin.paidAt ?? fin.date ?? fin.createdAt) ?? new Date();
  const issuedAt = new Date();

  // Names
  const contributorName =
    fin.customerName ??
    fin.customer?.fullName ??
    fin.customer?.name ??
    fin.customer?.displayName ??
    fin.name ??
    '';

  // Reference / Receipt
  const ref =
    fin.reference ??
    fin.ref ??
    fin.receiptNo ??
    fin.receipt ??
    fin.id ??
    '';

  // Payment method
  const method =
    fin.paymentMethod ??
    fin.method ??
    fin.via ??
    '';

  // Year
  const year = (paidAt?.getFullYear?.() ?? new Date().getFullYear()).toString();

  // Badge number (optional)
  const badge =
    cust?.badgeNumber ??
    fin.badgeNumber ??
    fin.customer?.badgeNumber ??
    '';

  // Return UNBRACKETED keys; the filler matches [Key] in templates.
  const ctx: Record<string, string> = {
    // Names (Somali + English variants funnel through "Name")
    'Name': contributorName,
    'Walaal Magaca': contributorName,
    'Brother/Sister Name': contributorName,
    'Magaca': contributorName,
    'Magaca Buuxa': contributorName,            // NEW: Somali “Full Name”

    // Contributor
    'Full Name of Contributor': contributorName,

    // Reference
    'Ref': safe(ref),
    'Reference': safe(ref),

    // Amount
    'Amount': amount,

    // Payment method
    'Payment Method': safe(method),

    // Dates
    'DD/MM/YYYY': format(new Date(), 'dd/MM/yyyy'),
    'Date of Payment': format(paidAt, 'dd/MM/yyyy'),
    'Date Issued': format(issuedAt, 'dd/MM/yyyy'),

    // Year
    'Year': year,

    // Optional badge
    'Badge Number': safe(badge),
  };

  return ctx;
}
