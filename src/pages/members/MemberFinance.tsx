import React, { useEffect, useState } from 'react';
import Finance from '../Finance';
import { useNavigate } from 'react-router-dom';

interface MemberSession {
  badgeNumber: string | number;
  customerId: string;
  email: string;
  fullName: string;
}

const MemberFinance = () => {
  const [session, setSession] = useState<MemberSession | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const raw = localStorage.getItem('memberSession');
    if (!raw) {
      navigate('/members/login');
      return;
    }
    try {
      const parsed: MemberSession = JSON.parse(raw);
      if (!parsed?.customerId) {
        navigate('/members/login');
        return;
      }
      setSession(parsed);
    } catch {
      navigate('/members/login');
    }
  }, [navigate]);

  if (!session) return null;

  return (
    <Finance
      memberMode
      memberCustomerId={session.customerId}
      // Keep for UI labeling/search if needed
      filterByBadge={String(session.badgeNumber)}
    />
  );
};

export default MemberFinance;
