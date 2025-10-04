// tools/fixPhoneNumbers.ts
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';

function normalizeUKPhone(phone: string): string {
  const cleaned = phone.trim().replace(/\s+/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('0')) return '+44' + cleaned.slice(1);
  if (cleaned.startsWith('44')) return '+' + cleaned;
  return '+44' + cleaned; // fallback
}

export const fixCustomerPhones = async () => {
  const snap = await getDocs(collection(db, 'customers'));
  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const raw = data.phone;

    if (!raw || typeof raw !== 'string') continue;

    const fixed = normalizeUKPhone(raw);
    if (fixed !== raw) {
      console.log(`Updating ${docSnap.id}: ${raw} → ${fixed}`);
      await updateDoc(doc(db, 'customers', docSnap.id), {
        phone: fixed,
      });
    }
  }

  console.log('✅ All phone numbers normalized.');
};
