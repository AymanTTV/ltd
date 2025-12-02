// src/pages/members/Register.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { db, auth } from '../../lib/firebase';
import toast from 'react-hot-toast';

interface MemberSession {
  badgeNumber: number | string;
  customerId: string;
  email: string;
  fullName: string;
}

// Normalize UK number format
const normalizePhoneNumber = (input: string): string => {
  const cleaned = input.replace(/\s+/g, '').replace(/[-()]/g, '');
  if (cleaned.startsWith('+44')) return cleaned;
  if (cleaned.startsWith('0044')) return '+44' + cleaned.slice(4);
  if (cleaned.startsWith('44')) return '+44' + cleaned.slice(2);
  if (cleaned.startsWith('0')) return '+44' + cleaned.slice(1);
  return cleaned;
};

const Register: React.FC = () => {
  const [accountNumber, setAccountNumber] = useState(''); // was badgeNumber
  const [phoneNumber, setPhoneNumber] = useState('');
  const [memberData, setMemberData] = useState<any>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const navigate = useNavigate();

  const handleLookup = async () => {
    const accountRaw = accountNumber.trim();
    const phoneRaw = phoneNumber.trim();

    if (!accountRaw || !phoneRaw) {
      toast.error('Please enter both account number and phone number');
      return;
    }

    const normalizedPhone = normalizePhoneNumber(phoneRaw);

    try {
      // Try numeric match (in case older docs stored as numbers)
      let snap = await getDocs(
        query(collection(db, 'customers'), where('badgeNumber', '==', parseInt(accountRaw, 10)))
      );

      // Then exact string match (zero-padded like "001")
      if (snap.empty) {
        snap = await getDocs(
          query(collection(db, 'customers'), where('badgeNumber', '==', accountRaw))
        );
      }

      if (snap.empty) {
        toast.error('No member with this account number');
        return;
      }

      const docSnap = snap.docs[0];
      const data = docSnap.data() as any;

      if (data.accountCreated) {
        toast.error('Member is already registered. Please login instead.');
        return;
      }

      if (data.status !== 'ACTIVE') {
        toast.error('Member is not active. Please contact the admin.');
        return;
      }

      const storedPhone = normalizePhoneNumber(data.mobile || '');
      if (normalizedPhone !== storedPhone) {
        toast.error('Phone number does not match our records');
        return;
      }

      setMemberData({ id: docSnap.id, ...data });
    } catch (err) {
      console.error('Lookup error:', err);
      toast.error('Error looking up account number and phone number');
    }
  };

  const handleRegister = async () => {
    if (!memberData) {
      toast.error('Please look up your account number and phone first');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    const email = memberData.email || `member${memberData.badgeNumber}@lta.local`;

    if (!memberData.email) {
      toast('Member has no email — a placeholder will be used.', { icon: '⚠️' });
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      await setDoc(doc(db, 'customers', memberData.id), {
        accountCreated: true,
        uid,
        email,
      }, { merge: true });

      await signOut(auth);

      const session: MemberSession = {
        badgeNumber: accountNumber,
        customerId: memberData.id,
        email,
        fullName: memberData.fullName,
      };
      localStorage.setItem('memberSession', JSON.stringify(session));

      toast.success('Registration successful!');
      navigate('/members/dashboard');
    } catch (err: any) {
      console.error('Registration error:', err);
      toast.error(`Registration failed: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-lg bg-white p-6 rounded-lg shadow-lg space-y-6">
        <div>
          <Link
            to="/members/auth"
            className="text-sm text-primary hover:underline"
            onClick={() => setMemberData(null)}
          >
            ← Back to login/register
          </Link>
        </div>

        <h2 className="text-xl font-bold text-center">Member Registration</h2>

        {!memberData ? (
          <>
            <input
              type="text"
              placeholder="Enter Account Number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full border px-4 py-2 rounded"
            />
            <input
              type="text"
              placeholder="Enter Phone Number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full border px-4 py-2 rounded mt-2"
            />
            <p className="text-xs text-gray-500 mt-1">
              Use the phone number registered with RNCharity (e.g. +447912345678 or 07912345678)
            </p>
            <button
              onClick={handleLookup}
              className="w-full bg-primary text-white py-2 rounded hover:bg-primary-600 mt-4"
            >
              Find My Info
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name</label>
              <input
                type="text"
                value={memberData.fullName}
                disabled
                className="w-full bg-gray-100 px-4 py-2 rounded"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={memberData.email || ''}
                onChange={(e) =>
                  setMemberData((prev: any) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                className="w-full border px-4 py-2 rounded"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Create Password</label>
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border px-4 py-2 rounded"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border px-4 py-2 rounded"
              />
            </div>

            <button
              onClick={handleRegister}
              className="w-full bg-primary text-white py-2 rounded hover:bg-primary-600"
            >
              Register
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Register;
