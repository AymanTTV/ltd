// src/pages/BulkEmail.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Search, Mail, Trash2, User, Check, Info } from 'lucide-react';
import {
  collection, query, where, orderBy, limit as fbLimit, getDocs,
  writeBatch, doc
} from 'firebase/firestore';
import { db } from '../lib/firebase';

import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

import { emailTemplates, EmailType, EmailTemplate } from '../constants/emailTemplates';
import { fillPlaceholders, buildFinanceContext } from '../utils/templateUtils';
import { sendEmail, EmailJSResponseStatus } from '../utils/emailService';
import { useEmailHistory, logEmailHistory } from '../hooks/useEmailHistory';
import { useCustomers } from '../hooks/useCustomers';
import SearchableSelect from '../components/ui/SearchableSelect';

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

/** Query order: prefer 'transactions', then 'finance', then 'finances' (fastest first for your data) */
const PREFER_COLLECTIONS = ['transactions', 'finance', 'finances'] as const;

async function directFinanceFetch(colName: string, rec: RecipientLite) {
  const colRef = collection(db, colName);
  const out: FinanceLike[] = [];

  // direct id matches
  try {
    const snap = await getDocs(query(colRef, where('customerId', '==', rec.id)));
    snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
  } catch {}
  try {
    const snap = await getDocs(query(colRef, where('customer.id', '==', rec.id)));
    snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
  } catch {}

  // badge matches (flat & nested)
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

  // exact name (nested)
  if (rec.name) {
    try {
      const snap = await getDocs(query(colRef, where('customer.fullName', '==', rec.name)));
      snap.forEach(d => out.push({ id: d.id, ...d.data() } as any));
    } catch {}
  }

  return out;
}

async function loadFinanceForRecipient(rec: RecipientLite): Promise<FinanceLike[]> {
  const out: FinanceLike[] = [];

  // 1) preferred collections first
  for (const colName of PREFER_COLLECTIONS) {
    const rows = await directFinanceFetch(colName, rec);
    out.push(...rows);
    if (out.length) break;
  }

  // 2) fallback: sample recent & local match (only if still empty)
  if (!out.length) {
    for (const colName of PREFER_COLLECTIONS) {
      const colRef = collection(db, colName);
      try {
        const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc'), fbLimit(150)));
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
function useDebounced<T>(value: T, ms = 200) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function BulkEmail() {
  const { user } = useAuth();
  const { can } = usePermissions();

  if (!can('bulkEmail' as any, 'view' as any)) {
    return <div className="p-4 text-sm text-red-600">Not authorized to view Bulk Email.</div>;
  }

  // Customers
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

  // State
  const [emailType, setEmailType] = useState<EmailType>('custom');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedQuery = useDebounced(searchQuery, 200);

  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [selectedFinanceId, setSelectedFinanceId] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [deadlineDate, setDeadlineDate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // finance cache: recipientId -> options
  const financeCacheRef = useRef<Map<string, { id: string; label: string }[]>>(new Map());
  const [financeOptions, setFinanceOptions] = useState<{ id: string; label: string }[]>([]);
  // keep full finance objects by id to fill placeholders
  const financeByIdRef = useRef<Map<string, any>>(new Map());

  const templates = emailTemplates[emailType] || [];
  const currentTemplate: EmailTemplate | undefined = useMemo(
    () => templates.find(t => t.id === selectedTemplateId),
    [templates, selectedTemplateId]
  );

  useEffect(() => {
    if (templates.length && !selectedTemplateId) setSelectedTemplateId(templates[0].id);
    else if (!templates.length) setSelectedTemplateId('');
    setSelectedRecipients([]);
    setSelectedFinanceId('');
    setSubject('');
    setMessage('');
  }, [emailType]);

  // multi-select allowed for all except finance
  const multiAllowed = emailType !== 'finance';

  const filteredRecipients = useMemo(() => {
    const q = norm(debouncedQuery);
    const base = customers;
    if (!q) return base.slice(0, 120); // cap for speed
    const res = base.filter(r =>
      norm(r.name).includes(q) ||
      norm(r.email).includes(q) ||
      norm(r.phone).includes(q) ||
      norm(r.badgeNumber).includes(q)
    );
    return res.slice(0, 120);
  }, [customers, debouncedQuery]);

  // Race-proof finance loader + instant cache hit
  const loadTokenRef = useRef(0);
  useEffect(() => {
    (async () => {
      setFinanceOptions([]);
      setSelectedFinanceId('');

      if (emailType !== 'finance') return;
      const rid = selectedRecipients[0];
      if (!rid) return;

      // show cached immediately if we have it
      if (financeCacheRef.current.has(rid)) {
        setFinanceOptions(financeCacheRef.current.get(rid)!);
      }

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
        // store full finance record for autofill
        financeByIdRef.current.set(id, f);
        return { id, label };
      });

      financeCacheRef.current.set(rid, opts); // cache for next time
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

  // Autofill template (preview)
  useEffect(() => {
    if (!currentTemplate || !selectedTemplateId || !templateReady) return;

    const ctx: Record<string, string> = {};
    ctx['DD/MM/YYYY'] = format(new Date(), 'dd/MM/yyyy');
    if (deadlineDate) {
      ctx['Deadline Date'] = deadlineDate;
      ctx['[Deadline Date]'] = deadlineDate; // bracketed variant
    }

    // For preview in the textarea, use the FIRST selected recipient
    const firstRecipient = customers.find(r => r.id === selectedRecipients[0]);
    if (firstRecipient) {
      const nm = firstRecipient.name || 'Member';
      ctx['Name'] = nm;
      ctx['[Name]'] = nm;
      ctx['[Walaal Magaca]'] = nm;             // Somali placeholder support
      ctx['[Brother/Sister Name]'] = nm;       // English variant support
    }

    // Merge finance placeholders when applicable
    if (emailType === 'finance' && selectedFinanceId) {
      const fin = financeByIdRef.current.get(selectedFinanceId);
      const custCtx = firstRecipient ? { badgeNumber: firstRecipient.badgeNumber } : undefined;
      Object.assign(ctx, buildFinanceContext(fin, custCtx));
    }

    setSubject(fillPlaceholders(currentTemplate.subjectTemplate, ctx));
    setMessage(fillPlaceholders(currentTemplate.bodyTemplate, ctx));
  }, [
    currentTemplate,
    selectedTemplateId,
    templateReady,
    selectedRecipients,
    deadlineDate,
    customers,
    emailType,
    selectedFinanceId
  ]);

  const toggleRecipient = (id: string) => {
    if (multiAllowed) {
      setSelectedRecipients(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
    } else {
      setSelectedRecipients(prev => (prev.includes(id) ? [] : [id]));
    }
  };

  const allVisibleSelected = useMemo(() => {
    if (!multiAllowed || filteredRecipients.length === 0) return false;
    return filteredRecipients.every(r => selectedRecipients.includes(r.id));
  }, [filteredRecipients, selectedRecipients, multiAllowed]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      // Deselect all visible
      const visibleIds = new Set(filteredRecipients.map(r => r.id));
      setSelectedRecipients(prev => prev.filter(id => !visibleIds.has(id)));
    } else {
      // Select all visible
      const newIds = filteredRecipients.map(r => r.id);
      setSelectedRecipients(prev => [...new Set([...prev, ...newIds])]);
    }
  };

  const handleSend = async () => {
    if (!subject || !message) return toast.error('Subject & message required');
    if (!selectedRecipients.length) return toast.error('Pick at least one recipient');
    if (!can('bulkEmail' as any, 'send' as any)) return toast.error('You do not have permission to send');

    // Partition recipients into valid / invalid emails
    const valids: RecipientLite[] = [];
    const invalids: RecipientLite[] = [];
    selectedRecipients
      .map(rid => customers.find(r => r.id === rid))
      .filter(Boolean)
      .forEach((r) => {
        const hasEmail = !!r!.email && String(r!.email).includes('@');
        (hasEmail ? valids : invalids).push(r as RecipientLite);
      });

    if (!valids.length) {
      toast.error('All selected recipients are missing a valid email address.');
      return;
    }
    if (invalids.length) {
      toast((t) => (
        <div>
          <div className="font-medium">Some recipients were skipped (no email):</div>
          <div className="text-sm opacity-80">
            {invalids.slice(0, 5).map(x => x.name || x.id).join(', ')}
            {invalids.length > 5 ? '…' : ''}
          </div>
          <button onClick={() => toast.dismiss(t.id)} className="mt-2 text-blue-600 underline text-sm">OK</button>
        </div>
      ), { duration: 5000 });
    }

    setLoading(true);
    let sent = 0;
    const baseSubject = subject;
    const baseMessage = message;

    for (const rec of valids) {
      try {
        // Personalize for each recipient
        const nm = rec.name || 'Member';
        const context: Record<string, string> = {
          'Name': nm,
          '[Name]': nm,
          '[Walaal Magaca]': nm,
          '[Brother/Sister Name]': nm,
          'Deadline Date': deadlineDate || '',
          '[Deadline Date]': deadlineDate || '',
          'DD/MM/YYYY': format(new Date(), 'dd/MM/yyyy'),
        };

        // If finance email (single-recipient), merge finance placeholders
        if (emailType === 'finance' && selectedFinanceId) {
          const fin = financeByIdRef.current.get(selectedFinanceId);
          Object.assign(context, buildFinanceContext(fin, { badgeNumber: rec.badgeNumber }));
        }

        const finalSubject = fillPlaceholders(baseSubject, context);
        const finalMessage = fillPlaceholders(baseMessage, context);

        await sendEmail({
          to_email: rec.email!,
          to_name: nm,
          subject: finalSubject,
          message: finalMessage
        });
        sent++;
      } catch (e: any) {
        console.error(e);
        const msg =
          e instanceof EmailJSResponseStatus
            ? `(${e.status}) ${e.text}`
            : 'Unknown error';
        toast.error(`Failed: ${rec.name || rec.id} ${msg}`);
      }
    }

    if (sent) {
      toast.success(`Sent ${sent} email${sent !== 1 ? 's' : ''}`);
      await logEmailHistory({
        sentBy: user?.uid || 'unknown',
        type: emailType,
        templateId: selectedTemplateId,
        recipients: selectedRecipients,
        subject,
        timestamp: new Date(),
      });
    }
    setLoading(false);
  };

  // History
  const { history } = useEmailHistory();
  const [historyRecipientFilter, setHistoryRecipientFilter] = useState<string>('');
  const filteredHistory = useMemo(() => {
    return (history || []).filter(h => {
      if (historyRecipientFilter) {
        const names = h.recipients
          .map(rid => customers.find(r => r.id === rid)?.name)
          .filter(Boolean)
          .join(', ')
          .toLowerCase();
        if (!names.includes(historyRecipientFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [history, historyRecipientFilter, customers]);

  const canClear = (user?.role === 'manager' || user?.role === 'admin');

  const handleClearHistory = async () => {
    if (!canClear) {
      toast.error('You are not allowed to clear history.');
      return;
    }
    if (!window.confirm('Delete ALL email history entries forever?')) return;

    try {
      const batch = writeBatch(db);
      (history || []).forEach(h => batch.delete(doc(db, 'emailHistory', h.id)));
      await batch.commit();
      toast.success('Email history cleared');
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
            className={`px-4 py-2 rounded ${emailType === t ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          >
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
        <select
          className="border col-span-2 md:col-span-2 p-2"
          value={selectedTemplateId}
          onChange={e => setSelectedTemplateId(e.target.value)}
        >
          <option value="">– Select Message… (manual) –</option>
          {templates.map(tpl => (<option key={tpl.id} value={tpl.id}>{tpl.name}</option>))}
        </select>
      </div>

      {/* Deadline input if template uses it */}
      {currentTemplate?.bodyTemplate?.includes('[Deadline Date]') && (
        <div>
          <label className="font-medium">Deadline Date</label>
          <input
            className="mt-1 w-full border rounded p-2"
            placeholder="e.g., 10 October 2025"
            value={deadlineDate}
            onChange={e => setDeadlineDate(e.target.value)}
          />
        </div>
      )}

      {/* Recipients */}
      <div className="bg-white p-4 rounded shadow space-y-2">
        <div className="flex items-center gap-4">
          <div className="relative flex-grow">
            <Search className="absolute left-2 top-2.5 text-gray-400 h-4 w-4"/>
            <input
              className="pl-8 pr-4 py-2 border rounded w-full"
              placeholder="Search customers…"
              value={searchQuery}
              onChange={e=>setSearchQuery(e.target.value)}
            />
          </div>
          {multiAllowed && filteredRecipients.length > 0 && (
             <button
                onClick={handleToggleSelectAll}
                className="px-3 py-2 text-sm border rounded bg-gray-50 hover:bg-gray-100 whitespace-nowrap"
             >
                {allVisibleSelected ? 'Deselect All' : `Select All (${filteredRecipients.length})`}
             </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredRecipients.map((r) => {
            const selected = selectedRecipients.includes(r.id);
            return (
              <div key={r.id} className={`p-3 rounded border ${selected ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
                <div className="flex justify-between">
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      <User size={14} className="text-blue-500" />
                      {r.name}{r.badgeNumber ? ` • #${r.badgeNumber}` : ''}
                      {selected && <Check size={14} className="text-blue-600" />}
                    </div>
                    <div className="text-sm text-gray-600">{asText(r.email)}</div>
                    <div className="text-sm text-gray-600">{asText(r.phone)}</div>
                  </div>
                  <button
                    onClick={() => toggleRecipient(r.id)}
                    className="p-1 bg-gray-100 rounded"
                    title={selected ? 'Unselect' : 'Select'}
                  >
                    <Mail className="h-4 w-4"/>
                  </button>
                </div>

                {/* Finance record picker (single only) */}
                {emailType==='finance' && selectedRecipients[0] === r.id && (
                  <div className="mt-3">
                    <SearchableSelect
                      key={`finance-${r.id}`} // force remount when recipient changes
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
            Finance confirmations are sent per recipient so you can link the correct finance record.
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="bg-white p-4 rounded shadow space-y-4">
        <div>
          <label className="font-medium">Subject</label>
          <input
            className="mt-1 w-full border rounded p-2"
            value={subject}
            onChange={e=>setSubject(e.target.value)}
            placeholder={currentTemplate && !templateReady ? 'Pick required record(s) to auto-fill…' : ''}
          />
        </div>
        <div>
          <label className="font-medium">Message</label>
        </div>
        <textarea
          className="mt-1 w-full border rounded p-2 h-[400px]"
          value={message}
          onChange={e=>setMessage(e.target.value)}
          placeholder={currentTemplate && !templateReady ? 'Pick required record(s) to auto-fill…' : ''}
        />

        <button
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
          onClick={handleSend}
          disabled={loading || !can('bulkEmail' as any, 'send' as any) || !templateReady}
        >
          {loading ? 'Sending…' : `Send Email${selectedRecipients.length > 1 ? ` to ${selectedRecipients.length}` : ''}`}
        </button>
      </div>

      {/* History */}
      <div className="bg-white p-4 rounded shadow">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-medium">Email History</h2>
          <div className="flex space-x-2">
            <input
              className="border p-1 rounded"
              placeholder="Recipient…"
              value={historyRecipientFilter}
              onChange={e=>setHistoryRecipientFilter(e.target.value)}
            />
          </div>

          {canClear && (
            <button
              onClick={handleClearHistory}
              className="flex items-center space-x-1 text-red-600 hover:underline"
            >
              <Trash2 size={16}/> <span>Clear History</span>
            </button>
          )}
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="border px-2 py-1">Date</th>
              <th className="border px-2 py-1">Type</th>
              <th className="border px-2 py-1">Template</th>
              <th className="border px-2 py-1">Recipients</th>
              <th className="border px-2 py-1">Subject</th>
            </tr>
          </thead>
          <tbody>
            {(filteredHistory || []).map(h => (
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
