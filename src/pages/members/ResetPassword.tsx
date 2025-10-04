// src/pages/members/ResetPassword.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  verifyPasswordResetCode,
  confirmPasswordReset,
} from 'firebase/auth';
import { auth } from '../../lib/firebase';
import toast from 'react-hot-toast';
import { KeyRound, Loader2, CheckCircle, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(true);
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [email, setEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  // read query params
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  useEffect(() => {
    const code = params.get('oobCode');
    setOobCode(code);
  }, [params]);

  useEffect(() => {
    const run = async () => {
      if (!oobCode) {
        setVerifying(false);
        toast.error('Invalid or missing reset code.');
        return;
      }
      try {
        const emailFromCode = await verifyPasswordResetCode(auth, oobCode);
        setEmail(emailFromCode);
      } catch (err: any) {
        console.error(err);
        toast.error('This reset link is invalid or has expired.');
      } finally {
        setVerifying(false);
      }
    };
    run();
  }, [oobCode]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (!oobCode) {
      toast.error('Missing reset code.');
      return;
    }
    try {
      setConfirming(true);
      await confirmPasswordReset(auth, oobCode, newPassword);
      setDone(true);
      toast.success('Password reset successful.');
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || 'Failed to reset password.');
    } finally {
      setConfirming(false);
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6 flex items-center gap-3">
          <Loader2 className="animate-spin" />
          <p>Verifying your reset link…</p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6 text-center">
          <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-green-50 flex items-center justify-center">
            <CheckCircle className="text-green-600" />
          </div>
          <h1 className="text-xl font-semibold mb-1">Password updated</h1>
          <p className="text-slate-600 mb-6">You can now log in with your new password.</p>
          <Link
            to="/members/login"
            className="inline-flex items-center justify-center rounded-lg bg-black text-white px-4 py-2.5 hover:opacity-90"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-slate-100">
            <KeyRound size={20} />
          </div>
          <h1 className="text-xl font-semibold">Reset your password</h1>
        </div>
        <p className="text-sm text-slate-600 mb-4">
          {email ? (
            <>Resetting password for <span className="font-medium">{email}</span></>
          ) : (
            'Enter a new password for your account.'
          )}
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium">New Password</span>
            <div className="relative">
              <input
                type="password"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-slate-400"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                required
              />
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2" size={18} />
            </div>
          </label>

          <button
            type="submit"
            disabled={confirming}
            className="w-full rounded-lg bg-black text-white py-2.5 font-medium hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {confirming ? <Loader2 className="animate-spin" size={18} /> : null}
            {confirming ? 'Updating…' : 'Update password'}
          </button>
        </form>

        <div className="mt-6">
          <Link to="/members/login" className="text-sm text-slate-600 hover:text-black">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
