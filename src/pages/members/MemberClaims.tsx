// src/pages/members/MemberClaims.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Invoices from '../Invoices';

type MemberSession = {
  badgeNumber: string | number;
  customerId: string;
  email: string;
  fullName: string;
};

const MemberClaims: React.FC = () => {
  const [session, setSession] = useState<MemberSession | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const raw = localStorage.getItem('memberSession');
    if (!raw) {
      navigate('/members/login');
      return;
    }
    try {
      const parsed = JSON.parse(raw) as MemberSession;
      if (!parsed?.customerId) {
        navigate('/members/login');
        return;
      }
      setSession(parsed);
    } catch {
      navigate('/members/login');
    }
  }, [navigate]);

  if (!session) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <Invoices
      memberMode
      memberCustomerId={session.customerId}
      filterByBadge={String(session.badgeNumber)}
    />
  );
};

export default MemberClaims;
