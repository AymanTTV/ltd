// src/components/customers/CustomerForm.tsx
import React, { useState, useEffect } from 'react';
import {
  addDoc,
  collection,
  doc,
  updateDoc,
  getDocs,
  query,
  orderBy,
  limit as fbLimit,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { Customer, Gender, Status } from '../../types/customer';
import { Upload } from 'lucide-react';
import CustomerSignature from './CustomerSignature';
import toast from 'react-hot-toast';

const STATUSES: Status[] = [
  'ACTIVE',
  'SUSPENDED',
  'INEED',
  'DICEASED',
  'COMMITTEE',
  'UNDER REVIEW',
  'AWAY',
];

const REGIONS: Customer['originalRegion'][] = [
  'NORTH LONDON',
  'NORTH WEST',
  'EAST LONDON',
  'SOUTH EAST',
  'SOUTH WEST',
  'WEST LONDON',
  'CENTRAL',
  'UNKNOWN',
];

// ------- Account Number helpers (stored in badgeNumber) -------
const pad3 = (n: number) => n.toString().padStart(3, '0');
const toInt = (v: any) => {
  const n = parseInt(String(v ?? '').trim(), 10);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Finds the highest existing badgeNumber (as number or zero-padded string)
 * and returns the next zero-padded string (e.g., max=1 → "002").
 * Primary: orderBy('badgeNumber','desc') and scan.
 * Fallback: orderBy('createdAt','desc') and scan.
 */
async function getNextAccountNumber(): Promise<string> {
  try {
    const snap = await getDocs(
      query(collection(db, 'customers'), orderBy('badgeNumber', 'desc'), fbLimit(50))
    );
    let max = 0;
    snap.forEach(d => {
      const n = toInt((d.data() as any).badgeNumber);
      if (n > max) max = n;
    });
    return pad3((max || 0) + 1);
  } catch {
    // ignore, try fallback
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'customers'), orderBy('createdAt', 'desc'), fbLimit(200))
    );
    let max = 0;
    snap.forEach(d => {
      const n = toInt((d.data() as any).badgeNumber);
      if (n > max) max = n;
    });
    return pad3((max || 0) + 1);
  } catch {
    return '001';
  }
}

// coercion helper to yyyy-mm-dd
const toYMD = (d: any): string => {
  try {
    if (!d) return '';
    if (typeof d?.toDate === 'function') d = d.toDate();
    const dt = d instanceof Date ? d : new Date(d);
    return isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
  } catch {
    return '';
  }
};

interface Props {
  customer?: Customer;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CustomerForm({ customer, onClose, onSuccess }: Props) {
  const [formData, setFormData] = useState({
    fullName: '',
    nickname: '',
    gender: 'male' as Gender,
    mobile: '',
    email: '',
    address: '',
    joinedDate: '',          // yyyy-mm-dd (independent)
    badgeNumber: '',         // Account Number (auto-filled)
    originalRegion: 'UNKNOWN' as Customer['originalRegion'],
    status: 'ACTIVE' as Status,
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [signatureData, setSignatureData] = useState<string>('');

  // -------- Form Population (Create vs Edit) --------
  useEffect(() => {
    let active = true;

    const setupForm = async () => {
      if (customer) {
        // ----- EDIT MODE -----
        let accountNum = customer.badgeNumber || '';
        if (!accountNum) {
          // If editing and badgeNumber is missing, fetch the next one
          try {
            accountNum = await getNextAccountNumber();
          } catch {
            accountNum = '001'; // fallback
          }
        }

        if (active) {
          setFormData({
            fullName: customer.fullName,
            nickname: customer.nickname || '',
            gender: customer.gender,
            mobile: customer.mobile,
            email: customer.email,
            address: customer.address,
            joinedDate: toYMD((customer as any).joinedDate) || toYMD((customer as any).createdAt),
            badgeNumber: accountNum, // Use the determined account number
            originalRegion: customer.originalRegion,
            status: customer.status ?? 'ACTIVE',
          });
          setPhotoPreview(customer.photoUrl);
          setSignatureData(customer.signature || '');
        }
      } else {
        // ----- CREATE MODE -----
        // Fetch next account number only if the field is currently empty
        try {
          const next = await getNextAccountNumber();
          if (active) {
            setFormData(prev => ({
              ...prev,
              badgeNumber: prev.badgeNumber || next,
            }));
          }
        } catch {
          if (active) {
            setFormData(prev => ({ ...prev, badgeNumber: prev.badgeNumber || '001' }));
          }
        }
      }
    };

    setupForm();

    return () => { active = false; };
  }, [customer]);


  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoFile(f);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const uploadIf = async (file: File | null, path: string) => {
    if (!file) return null;
    const snap = await uploadBytes(ref(storage, path), file);
    return getDownloadURL(snap.ref);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Photo
      const photoUrl = photoFile
        ? await uploadIf(photoFile, `customers/${Date.now()}/photo`)
        : customer?.photoUrl ?? null;

      // payload (only the fields we keep)
      const payload: any = {
        fullName: formData.fullName,
        nickname: formData.nickname || null,
        gender: formData.gender,
        mobile: formData.mobile,
        email: formData.email,
        address: formData.address,
        // ✅ Joined Date persisted explicitly (independent from createdAt)
        joinedDate: formData.joinedDate ? new Date(formData.joinedDate) : null,
        // ✅ Account Number (stored as badgeNumber)
        badgeNumber: formData.badgeNumber || null,
        originalRegion: formData.originalRegion,
        status: formData.status,
        signature: signatureData || null,
        updatedAt: new Date(),
        createdAt: (customer as any)?.createdAt || new Date(),
      };
      if (photoUrl) payload.photoUrl = photoUrl;

      if (customer) {
        await updateDoc(doc(db, 'customers', customer.id), payload);
        toast.success('Member updated');
      } else {
        await addDoc(collection(db, 'customers'), payload);
        toast.success('Member added');
      }
      onClose();
      onSuccess?.();
    } catch (err) {
      console.error('Save failed', err);
      toast.error('Save failed');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Full Name */}
        <div>
          <label className="form-label">Full Name *</label>
          <input
            className="form-input"
            value={formData.fullName}
            onChange={e => setFormData({ ...formData, fullName: e.target.value })}
            required
          />
        </div>

        {/* Nickname */}
        <div>
          <label className="form-label">Nickname</label>
          <input
            className="form-input"
            value={formData.nickname}
            onChange={e => setFormData({ ...formData, nickname: e.target.value })}
          />
        </div>

        {/* Gender */}
        <div>
          <label className="form-label">Gender *</label>
          <select
            className="form-select"
            value={formData.gender}
            onChange={e =>
              setFormData({ ...formData, gender: e.target.value as Gender })
            }
            required
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Mobile */}
        <div>
          <label className="form-label">Mobile *</label>
          <input
            className="form-input"
            value={formData.mobile}
            onChange={e => setFormData({ ...formData, mobile: e.target.value })}
            required
          />
        </div>

        {/* Email */}
        <div>
          <label className="form-label">Email</label>
          <input
            className="form-input"
            type="email"
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
          />
        </div>

        {/* Joined Date (prefills on edit) */}
        <div>
          <label className="form-label">Joined Date *</label>
          <input
            className="form-input"
            type="date"
            value={formData.joinedDate}
            onChange={e =>
              setFormData({ ...formData, joinedDate: e.target.value })
            }
            required
          />
        </div>

        {/* Region */}
        <div>
          <label className="form-label">Original Region *</label>
          <select
            className="form-select"
            value={formData.originalRegion}
            onChange={e =>
              setFormData({
                ...formData,
                originalRegion: e.target.value as any,
              })
            }
            required
          >
            {REGIONS.map(region => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>

        {/* Account Number (auto-filled; no longer read-only) */}
        <div>
          <label className="form-label">Account Number</label>
          <input
            className="form-input"
            value={formData.badgeNumber}
            onChange={e => setFormData({ ...formData, badgeNumber: e.target.value })}
            placeholder="Auto-filled (e.g., 002)"
          />
        </div>

        {/* Status */}
        <div>
          <label className="form-label">Status *</label>
          <select
            className="form-select"
            value={formData.status}
            onChange={e =>
              setFormData({ ...formData, status: e.target.value as Status })
            }
            required
          >
            {STATUSES.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Address */}
        <div className="md:col-span-2">
          <label className="form-label">Address *</label>
          <textarea
            className="form-textarea"
            value={formData.address}
            onChange={e => setFormData({ ...formData, address: e.target.value })}
            required
          />
        </div>
      </div>

      {/* Photo Upload */}
      <div>
        <label className="form-label">Photo Upload</label>
        <div className="flex items-center space-x-4">
          {photoPreview && (
            <img src={photoPreview} className="h-16 w-16 rounded-full" />
          )}
          <label className="btn btn-outline inline-flex items-center">
            <Upload className="mr-2" /> Photo
            <input type="file" accept="image/*" hidden onChange={handlePhoto} />
          </label>
        </div>
      </div>

      {/* Signature */}
      <CustomerSignature value={signatureData} onChange={setSignatureData} />

      {/* Actions */}
      <div className="flex justify-end space-x-2">
        <button type="button" onClick={onClose} className="btn btn-outline">
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {customer ? 'Update Member' : 'Add Member'}
        </button>
      </div>
    </form>
  );
}