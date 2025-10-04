// src/hooks/useEmailHistory.ts
import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, orderBy, query, addDoc, Timestamp } from 'firebase/firestore';
import { EmailType } from '../constants/emailTemplates';

export type EmailHistoryItem = {
  id: string;
  sentBy: string;
  type: EmailType;
  templateId: string;
  recipients: string[]; // member ids
  subject: string;
  timestamp: Date;
};

export function useEmailHistory() {
  const [history, setHistory] = useState<EmailHistoryItem[]>([]);
  useEffect(() => {
    const q = query(collection(db,'emailHistory'), orderBy('timestamp','desc'));
    const unsub = onSnapshot(q, snap => {
      const arr: EmailHistoryItem[] = [];
      snap.forEach(d => {
        const data: any = d.data();
        arr.push({
          id: d.id,
          sentBy: data.sentBy,
          type: data.type,
          templateId: data.templateId,
          recipients: data.recipients || [],
          subject: data.subject || '',
          timestamp: (data.timestamp?.toDate?.() || new Date(data.timestamp)) || new Date(),
        });
      });
      setHistory(arr);
    });
    return () => unsub();
  }, []);
  return { history };
}

export async function logEmailHistory(item: Omit<EmailHistoryItem,'id'|'timestamp'> & { timestamp?: Date }) {
  await addDoc(collection(db,'emailHistory'), {
    ...item,
    timestamp: Timestamp.fromDate(item.timestamp || new Date())
  });
}
