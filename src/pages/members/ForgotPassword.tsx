// src/pages/members/ForgotPassword.tsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2, Mail, ArrowLeft } from "lucide-react";

import { auth } from "../../lib/firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";

// TEMP: verify we're pointing at the right Firebase project
// Expect: "lta-association"
console.log("PROJECT", import.meta.env.VITE_FIREBASE_PROJECT_ID);

const ForgotPassword: React.FC = () => {
  const [identifier, setIdentifier] = useState(""); // badge OR email
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = identifier.trim();
    if (!input) {
      toast.error("Enter your badge number or email.");
      return;
    }

    try {
      setSending(true);

      // Force the same region you deployed to: us-central1
      const functions = getFunctions(auth.app, "us-central1");
      const ensureMemberAuth = httpsCallable(functions, "ensureMemberAuth");

      // If it contains '@', treat as email; else treat as badge.
      const payload = input.includes("@")
        ? { email: input.toLowerCase() }
        : { badge: input };

      // 1) Ensure a matching Auth user exists for this member
      const res: any = await ensureMemberAuth(payload);
      const memberEmail: string | undefined = res?.data?.email;

      if (!memberEmail) {
        // Keep generic success (user enumeration protection)
        toast.success("Password reset email sent. Please check your inbox and spam folder!");
        navigate("/members/login");
        return;
      }

      // 2) Send the reset link using Firebase Auth
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : (import.meta as any).env?.VITE_APP_URL || "http://localhost:5173";

      await sendPasswordResetEmail(auth, memberEmail, {
        url: `${origin}/members/reset`,
        handleCodeInApp: true,
      });

      toast.success("If an account exists, a reset link has been sent.");
      navigate("/members/login");
    } catch (err: any) {
      // DEBUG MODE: show the real error instead of masking it
      console.error("ForgotPassword error:", err);
      toast.error(err?.code || err?.message || "Reset failed");
      // After you fix the issue, you can revert to a generic success toast here.
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-slate-100">
            <Mail size={20} />
          </div>
          <h1 className="text-xl font-semibold">Forgot your password?</h1>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Enter your <b>badge number</b> or <b>email</b>. We’ll send you a secure reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Badge or Email</span>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. 1042   or   driver@example.com"
              required
              autoFocus
            />
          </label>

          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-lg bg-black text-white py-2.5 font-medium hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {sending ? <Loader2 className="animate-spin" size={18} /> : null}
            {sending ? "Sending link…" : "Send reset link"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between">
          <Link to="/members/login" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-black">
            <ArrowLeft size={16} />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
