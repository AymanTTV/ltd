// src/pages/WhatsappCommunication.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Search, MessageSquareText, Trash2, User, Check, Info } from 'lucide-react';
import {
  collection, query, where, orderBy, limit as fbLimit, getDocs, writeBatch, doc
} from 'firebase/firestore';
import { db } from '../lib/firebase';

import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

import { emailTemplates, EmailType, EmailTemplate } from '../constants/emailTemplates';
import { fillPlaceholders, buildFinanceContext } from '../utils/templateUtils';
import { useWhatsappHistory, logWhatsappHistory } from '../hooks/useWhatsappHistory';
import { useCustomers } from '../hooks/useCustomers';
import SearchableSelect from '../components/ui/SearchableSelect';
import Modal from '../components/ui/Modal';

/* ───────── helpers ───────── */
const toDate = (d: any): Date | null => {
  try {
    if (!d) return null;
    if (typeof d?.toDate === 'function') return d.toDate();
    const t = new Date(d);
    return isNaN(+t) ? null : t;
  } catch { return null; }
};
const fmt = (d: any, pat = 'dd/MM/yyyy') => (toDate(d) ? format(toDate(d) as Date, pat) : '');
const asText = (v: any): string => {
  if (v == null) return '';
  if (Array.isArray(v)) return v.filter(Boolean).map(asText).join(' ');
  if (typeof v === 'number') return String(v);
  if (typeof v !== 'string') return String(v ?? '');
  return v;
};
const norm = (v: any) => asText(v).trim().toLowerCase();
const digits = (v: any) => asText(v).replace(/\D/g, '');
const tailId = (v: any) => {
  const s = asText(v);
  if (!s) return '';
  const parts = s.split('/');
  return parts[parts.length - 1];
};

/** Normalize phone for wa.me; default to UK +44 if it starts with 0 */
function normalizeForWhatsApp(phone?: string): string | null {
  if (!phone) return null;
  let p = digits(phone);
  if (!p) return null;
  if (p.startsWith('00')) p = p.slice(2);        // 0044… -> 44…
  if (p.startsWith('0'))  p = '44' + p.slice(1); // 07… -> 447…
  return p; // assume already with CC if not starting with 0
}
function buildWhatsAppLink(phone: string, text: string) {
  const p = normalizeForWhatsApp(phone);
  if (!p) return null;
  const msg = encodeURIComponent(text || '');
  return `https://wa.me/${p}?text=${msg}`;
}

type RecipientLite = {
  id: string;
  idAliases: string[];
  name?: string;
  email?: string;
  phone?: string;
  badgeNumber?: string | number;
};
type FinanceLike = {
  id: string;
  createdAt?: any;
  date?: any;
  customerId?: string;
  customer?: any;
  customerName?: string;
  badgeNumber?: string | number;
  phone?: string;
  contactPhone?: string;
  email?: string;
  contactEmail?: string;
  [k: string]: any;
};

const recipientIdAliases = (c: any): string[] => {
  const raw = [
    c?.id, c?.docId, c?.uid, c?.userId, c?.memberId, c?.customerId, c?.key, c?.__id,
    c?.ref?.id, c?.refId, c?.doc?.id, c?.firestoreId,
    tailId(c?.ref), tailId(c?.path), tailId(c?.docPath),
  ].map(asText).filter(Boolean);
  return Array.from(new Set(raw));
};

function financeMatchesRecipientLocal(f: FinanceLike, r: RecipientLite) {
  const idHits = [
    asText(f.customerId),
    tailId(f.customerId),
    asText(f.customer?.id),
    tailId(f.customer?.id),
  ].filter(Boolean);
  if (idHits.some(id => r.idAliases.includes(id))) return true;

  const finBadge = asText(f.badgeNumber ?? f.customer?.badgeNumber);
  if (finBadge && asText(r.badgeNumber) && norm(finBadge) === norm(r.badgeNumber)) return true;

  if (f.customerName && r.name && norm(f.customerName) === norm(r.name)) return true;
  if (f.customer?.fullName && r.name && norm(f.customer.fullName) === norm(r.name)) return true;

  const finPhone = digits(f.phone ?? f.contactPhone ?? f.customer?.phone ?? f.customer?.mobile);
  const recPhone = digits(r.phone);
  if (finPhone && recPhone && (finPhone.endsWith(recPhone) || recPhone.endsWith(finPhone))) return true;

  const finEmail = norm(f.email ?? f.contactEmail ?? f.customer?.email);
  const recEmail = norm(r.email);
  if (finEmail && recEmail && finEmail === recEmail) return true;

  return false;
}

async function loadFinanceForRecipient(rec: RecipientLite): Promise<FinanceLike[]> {
  const names = ['transactions', 'finance', 'finances']; // prefer transactions first
  const out: FinanceLike[] = [];

  for (const colName of names) {
    const colRef = collection(db, colName);

    try {
      const snap = await getDocs(query(colRef, where('customerId', '==', rec.id)));
      snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
    } catch {}
    try {
      const snap = await getDocs(query(colRef, where('customer.id', '==', rec.id)));
      snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
    } catch {}

    if (rec.badgeNumber != null && rec.badgeNumber !== '') {
      const num = Number(rec.badgeNumber);
      if (!Number.isNaN(num)) {
        try {
          const snap = await getDocs(query(colRef, where('badgeNumber', '==', num)));
          snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
        } catch {}
        try {
          const snap = await getDocs(query(colRef, where('customer.badgeNumber', '==', num)));
          snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
        } catch {}
      }
    }

    if (rec.name) {
      try {
        const snap = await getDocs(query(colRef, where('customer.fullName', '==', rec.name)));
        snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
      } catch {}
    }

    if (out.length) break;
  }

  if (!out.length) {
    for (const colName of names) {
      const colRef = collection(db, colName);
      try {
        const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc'), fbLimit(200)));
        const pool: FinanceLike[] = [];
        snap.forEach(d => pool.push({ id: d.id, ...d.data() } as any));
        pool.forEach(f => { if (financeMatchesRecipientLocal(f, rec)) out.push(f); });
        if (out.length) break;
      } catch {}
    }
  }

  const seen = new Set<string>();
  return out.filter(f => (seen.has(f.id) ? false : (seen.add(f.id), true)));
}

/* debounce hook */
function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function WhatsappCommunication() {
  const { user } = useAuth();
  const { can } = usePermissions();

  if (!can('whatsapp' as any, 'view' as any)) {
    return <div className="p-4 text-sm text-red-600">Not authorized to view WhatsApp Communication.</div>;
  }

  const customersBag: any = (useCustomers?.() as any) ?? {};
  const customersRaw: any[] =
    customersBag.customers || customersBag.items || customersBag.records || customersBag.members || [];

  const customers: RecipientLite[] = useMemo(() => {
    return (customersRaw || [])
      .map((c: any) => {
        const aliases = recipientIdAliases(c);
        const primary = aliases[0] || tailId(c?.path) || tailId(c?.ref);
        if (!primary) return null;
        const name =
          c?.fullName || c?.name || c?.displayName ||
          [asText(c?.firstName), asText(c?.lastName)].filter(Boolean).join(' ') || 'Member';
        return {
          id: primary,
          idAliases: aliases,
          name,
          email: c?.email || c?.contactEmail || '',
          phone: c?.mobile || c?.whatsapp || c?.phone || c?.tel || '',
          badgeNumber: c?.badgeNumber ?? c?.badge ?? c?.memberNo ?? '',
        } as RecipientLite;
      })
      .filter(Boolean) as RecipientLite[];
  }, [customersRaw]);

  const [emailType, setEmailType] = useState<EmailType>('custom');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedQuery = useDebounced(searchQuery, 250);

  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [selectedFinanceId, setSelectedFinanceId] = useState<string>('');
  const [financeOptions, setFinanceOptions] = useState<{ id: string; label: string }[]>([]);
  const [subject, setSubject] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [deadlineDate, setDeadlineDate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // store full finance rows by id so we can fill placeholders
  const financeByIdRef = useRef<Map<string, any>>(new Map());

  const templates = emailTemplates[emailType] || [];
  const currentTemplate: EmailTemplate | undefined = useMemo(
    () => templates.find(t => t.id === selectedTemplateId),
    [templates, selectedTemplateId]
  );

  useEffect(() => {
    if (templates.length && !selectedTemplateId) setSelectedTemplateId(templates[0].id);
    setSelectedRecipients([]);
    setSelectedFinanceId('');
    setSubject('');
    setMessage('');
  }, [emailType]);

  // ALWAYS single-recipient for WhatsApp
  const multiAllowed = false;

  const filteredRecipients = useMemo(() => {
    const q = norm(debouncedQuery);
    const base = customers;
    if (!q) return base.slice(0, 150);
    const res = base.filter(r =>
      norm(r.name).includes(q) ||
      norm(r.email).includes(q) ||
      norm(r.phone).includes(q) ||
      norm(r.badgeNumber).includes(q)
    );
    return res.slice(0, 150);
  }, [customers, debouncedQuery]);

  // Race-proof finance loader
  const loadTokenRef = useRef(0);
  useEffect(() => {
    (async () => {
      setFinanceOptions([]);
      setSelectedFinanceId('');

      if (emailType !== 'finance') return;
      const rid = selectedRecipients[0];
      if (!rid) return;
      const rec = customers.find(r => r.id === rid);
      if (!rec) return;

      const token = ++loadTokenRef.current;
      const rows = await loadFinanceForRecipient(rec);
      if (token !== loadTokenRef.current) return;

      const sorted = rows
        .slice()
        .sort((a, b) => {
          const da = toDate(a.createdAt ?? a.date)?.getTime() ?? 0;
          const db = toDate(b.createdAt ?? b.date)?.getTime() ?? 0;
          return db - da;
        });

      const opts = sorted.map((f) => {
        const who = f.customerName || f.customer?.fullName || rec.name || 'Finance';
        const when = fmt(f.createdAt ?? f.date, 'dd/MM/yyyy');
        const amount = f.amount != null ? `£${Number(f.amount).toFixed(2)}` : '';
        const label = [who, amount, when].filter(Boolean).join(' • ');
        const id = asText(f.id);
        // keep the full record for autofill
        financeByIdRef.current.set(id, f);
        return { id, label };
      });

      setFinanceOptions(opts);
      setSelectedFinanceId('');
    })();
  }, [emailType, selectedRecipients, customers]);

  const templateReady = useMemo(() => {
    if (!currentTemplate) return false;
    if (!selectedRecipients.length) return false;
    if (emailType === 'finance') {
      if (selectedRecipients.length !== 1) return false;
      if (currentTemplate.requiredFields?.includes('finance') && !selectedFinanceId) return false;
    }
    return true;
  }, [currentTemplate, emailType, selectedRecipients, selectedFinanceId]);

  // Autofill (preview)
  useEffect(() => {
    if (!currentTemplate || !selectedTemplateId || !templateReady) return;
    const rec = customers.find(r => r.id === selectedRecipients[0]);
    const ctx: Record<string, string> = {};

    // Common placeholders
    ctx['DD/MM/YYYY'] = format(new Date(), 'dd/MM/yyyy');
    if (deadlineDate) {
      ctx['Deadline Date'] = deadlineDate;   // unbracketed
      ctx['[Deadline Date]'] = deadlineDate; // bracketed
    }
    if (selectedRecipients.length === 1 && rec?.name) {
      ctx['Name'] = rec.name;
      ctx['[Name]'] = rec.name;
      ctx['[Walaal Magaca]'] = rec.name;
      ctx['[Brother/Sister Name]'] = rec.name;
    }

    // Finance placeholders when applicable
    if (emailType === 'finance' && selectedFinanceId) {
      const fin = financeByIdRef.current.get(selectedFinanceId);
      const custCtx = rec ? { badgeNumber: rec.badgeNumber } : undefined;
      Object.assign(ctx, buildFinanceContext(fin, custCtx));
    }

    setSubject(fillPlaceholders(currentTemplate.subjectTemplate, ctx));
    setMessage(fillPlaceholders(currentTemplate.bodyTemplate, ctx));
  }, [
    currentTemplate,
    selectedTemplateId,
    templateReady,
    emailType,
    selectedRecipients,
    selectedFinanceId,
    deadlineDate,
    customers
  ]);

  const toggleRecipient = (id: string) => {
    // single-select behavior
    setSelectedRecipients(prev => (prev.includes(id) ? [] : [id]));
  };

  const openLinks = async () => {
    if (!subject || !message) return toast.error('Subject & message required');
    if (!selectedRecipients.length) return toast.error('Pick one recipient');
    if (!can('whatsapp' as any, 'send' as any)) return toast.error('You do not have permission to send');

    const r = customers.find(x => x.id === selectedRecipients[0]);
    if (!r) return toast.error('Recipient not found');

    const pn = normalizeForWhatsApp(r.phone || '');
    if (!pn) return toast.error(`Missing/invalid phone for: ${r.name || r.id}`);

    setLoading(true);

    // Personalize per-recipient
    const ctx: Record<string, string> = {
      'Name': r.name || 'Member',
      '[Name]': r.name || 'Member',
      '[Walaal Magaca]': r.name || 'Member',
      '[Brother/Sister Name]': r.name || 'Member',
      'DD/MM/YYYY': format(new Date(), 'dd/MM/yyyy'),
    };
    if (deadlineDate) {
      ctx['Deadline Date'] = deadlineDate;
      ctx['[Deadline Date]'] = deadlineDate;
    }
    if (emailType === 'finance' && selectedFinanceId) {
      const fin = financeByIdRef.current.get(selectedFinanceId);
      Object.assign(ctx, buildFinanceContext(fin, { badgeNumber: r.badgeNumber }));
    }

    const finalSubject = fillPlaceholders(subject, ctx);
    const finalMessage = fillPlaceholders(message, ctx);

    const text = [
      `*${emailType.charAt(0).toUpperCase() + emailType.slice(1)}*`,
      finalSubject?.trim(),
      '',
      (finalMessage || '').trim(),
    ].join('\n').trim();

    const link = buildWhatsAppLink(r.phone || '', text);
    if (!link) {
      setLoading(false);
      return toast.error('Could not build WhatsApp link');
    }

    try {
      window.open(link, '_blank', 'noopener,noreferrer');
      toast.success('Opened WhatsApp chat');
      await logWhatsappHistory({
        sentBy: user?.uid || 'unknown',
        type: emailType,
        templateId: selectedTemplateId,
        recipients: selectedRecipients,
        subject: finalSubject,
        body: (finalMessage || '').trim(),
        timestamp: new Date(),
      });
    } catch (e) {
      console.error(e);
      toast.error(`Couldn’t open WhatsApp for ${r.name || r.phone}`);
    } finally {
      setLoading(false);
    }
  };

  /* History + Clear */
  const { history } = useWhatsappHistory();
  const canClear = user?.role === 'manager' || user?.role === 'admin';

  const handleClearHistory = async () => {
    if (!canClear) {
      toast.error('You are not allowed to clear history.');
      return;
    }
    if (!window.confirm('Delete ALL WhatsApp history entries forever?')) return;
    try {
      const batch = writeBatch(db);
      (history || []).forEach(h => batch.delete(doc(db, 'whatsappHistory', h.id)));
      await batch.commit();
      toast.success('WhatsApp history cleared');
    } catch (e) {
      console.error(e);
      toast.error('Failed to clear history');
    }
  };

  return (
    <div className="space-y-6">
      {/* Type + Template */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {(Object.keys(emailTemplates) as EmailType[]).map(t => (
          <button
            key={t}
            onClick={() => setEmailType(t)}
            className={`px-4 py-2 rounded ${emailType === t ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700'}`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
        <select
          className="border col-span-2 md:col-span-2 p-2 rounded focus:ring-2 focus:ring-green-400"
          value={selectedTemplateId}
          onChange={e => setSelectedTemplateId(e.target.value)}
        >
          <option value="">– Select Message… (manual) –</option>
          {templates.map(tpl => (<option key={tpl.id} value={tpl.id}>{tpl.name}</option>))}
        </select>
      </div>

      {/* Deadline */}
      {currentTemplate?.bodyTemplate?.includes('[Deadline Date]') && (
        <div>
          <label className="font-medium text-green-700">Deadline Date</label>
          <input
            className="mt-1 w-full border rounded p-2 focus:ring-2 focus:ring-green-400"
            placeholder="e.g., 10 October 2025"
            value={deadlineDate}
            onChange={e => setDeadlineDate(e.target.value)}
          />
        </div>
      )}

      {/* Recipients */}
      <div className="bg-white p-4 rounded shadow space-y-2 border border-green-100">
        <div className="relative">
          <Search className="absolute left-2 top-2 text-green-400" />
          <input
            className="pl-8 pr-4 py-2 border rounded w-full focus:ring-2 focus:ring-green-400"
            placeholder="Search customers…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredRecipients.map((r) => {
            const selected = selectedRecipients.includes(r.id);
            return (
              <div key={r.id} className={`p-3 rounded border ${selected ? 'border-green-600 bg-green-50' : 'border-gray-200'}`}>
                <div className="flex justify-between">
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      <User size={14} className="text-blue-500" />
                      {r.name}{r.badgeNumber ? ` • #${r.badgeNumber}` : ''}
                      {selected && <Check size={14} className="text-green-600" />}
                    </div>
                    <div className="text-sm text-gray-600">{asText(r.email)}</div>
                    <div className="text-sm text-gray-600">{asText(r.phone)}</div>
                  </div>
                  <button
                    onClick={() => toggleRecipient(r.id)}
                    className="p-1 bg-green-100 rounded text-green-700"
                    title={selected ? 'Unselect' : 'Select'}
                  >
                    <MessageSquareText className="h-4 w-4" />
                  </button>
                </div>

                {emailType==='finance' && selectedRecipients[0] === r.id && (
                  <div className="mt-3">
                    <SearchableSelect
                      key={`finance-${r.id}`} // force remount on recipient change
                      label="Select Finance Record"
                      options={financeOptions}
                      value={selectedFinanceId}
                      onChange={setSelectedFinanceId}
                    />
                    {!financeOptions.length && (
                      <div className="mt-2 text-xs text-amber-600 flex items-center gap-1">
                        <Info size={14}/> No finance records matched this recipient.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!filteredRecipients.length && (
            <div className="text-sm text-gray-500">No customers found.</div>
          )}
        </div>

        {!multiAllowed && (
          <div className="text-xs text-gray-500">
            WhatsApp messages are opened one at a time to personalize each chat.
          </div>
        )}
      </div>

      {/* Composer + Preview */}
      <div className="bg-white p-4 rounded shadow space-y-4 border border-green-100">
        <div>
          <label className="font-medium text-green-700">Subject</label>
          <input
            className="mt-1 w-full border rounded p-2 focus:ring-2 focus:ring-green-400"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder={currentTemplate && !templateReady ? 'Pick required record(s) to auto-fill…' : ''}
          />
        </div>
        <div>
          <label className="font-medium text-green-700">Message</label>
          <textarea
            className="mt-1 w-full border rounded p-2 h-[400px] focus:ring-2 focus:ring-green-400"
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder={currentTemplate && !templateReady ? 'Pick required record(s) to auto-fill…' : ''}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            className="bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={openLinks}
            disabled={loading || !can('whatsapp' as any, 'send' as any) || !templateReady}
          >
            {loading ? 'Opening…' : 'Open in WhatsApp'}
          </button>

          <button
            type="button"
            className="px-4 py-2 rounded border text-green-700 border-green-300 hover:bg-green-50"
            onClick={() => setPreviewOpen(true)}
          >
            Preview
          </button>
        </div>
      </div>

      {/* Preview Modal */}
      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title="WhatsApp Preview" size="lg">
        {selectedRecipients.length === 0 ? (
          <div className="text-sm text-gray-600">Select a recipient to preview.</div>
        ) : (
          <div className="space-y-3">
            {(() => {
              const raw = [
                `*${emailType.charAt(0).toUpperCase() + emailType.slice(1)}*`,
                subject?.trim(),
                '',
                (message || '').trim(),
              ].join('\n').trim();
              return (
                <>
                  <div className="text-xs text-gray-500">
                    {raw.length.toLocaleString()} chars · {raw.split('\n').length} lines
                  </div>
                  <div className="inline-block rounded-2xl px-3 py-2 bg-gray-50 border text-[0.95rem] leading-6 whitespace-pre-wrap">
                    {raw}
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button className="px-4 py-2 rounded border hover:bg-gray-50" onClick={() => setPreviewOpen(false)}>
                      Close
                    </button>
                    <button
                      className="bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
                      onClick={() => { setPreviewOpen(false); openLinks(); }}
                      disabled={!can('whatsapp' as any, 'send' as any) || !templateReady}
                    >
                      Open in WhatsApp
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* History */}
      <div className="bg-white p-4 rounded shadow border border-green-100">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-medium text-green-700">WhatsApp History</h2>

          {canClear && (
            <button
              onClick={handleClearHistory}
              className="flex items-center space-x-1 text-red-600 hover:underline"
            >
              <Trash2 size={16} /> <span>Clear History</span>
            </button>
          )}
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="border px-2 py-1">Date</th>
              <th className="border px-2 py-1">Type</th>
              <th className="border px-2 py-1">Template</th>
              <th className="border px-2 py-1">Recipient</th>
              <th className="border px-2 py-1">Subject</th>
            </tr>
          </thead>
          <tbody>
            {(history || []).map(h => (
              <tr key={h.id}>
                <td className="border px-2 py-1">{fmt(h.timestamp, 'dd/MM/yyyy HH:mm')}</td>
                <td className="border px-2 py-1">{h.type}</td>
                <td className="border px-2 py-1">{h.templateId}</td>
                <td className="border px-2 py-1">
                  {h.recipients
                    .map(rid => customers.find(r => r.id === rid)?.name)
                    .filter(Boolean)
                    .join(', ')
                  }
                </td>
                <td className="border px-2 py-1">{h.subject}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
