// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { User } from '../types';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: Error | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(
      async (firebaseUser: FirebaseUser | null) => {
        try {
          if (firebaseUser) {
            try {
              const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
              if (userDoc.exists()) {
                const userData = userDoc.data();
                setUser({
                  id: userDoc.id,
                  ...userData,
                  createdAt: userData.createdAt?.toDate() || new Date(),
                } as User);
              } else {
                // Fallback: treat as a basic member with limited access
                console.warn('No /users doc found, assuming member');
                setUser({
                  id: firebaseUser.uid,
                  name: firebaseUser.displayName || '',
                  email: firebaseUser.email || '',
                  role: 'member',
                  createdAt: new Date(),
                });
              }
            } catch (err: any) {
              console.warn('Error fetching /users doc, assuming member:', err.message);
              setUser({
                id: firebaseUser.uid,
                name: firebaseUser.displayName || '',
                email: firebaseUser.email || '',
                role: 'member',
                createdAt: new Date(),
              });
            }
          } else {
            setUser(null);
          }
        } catch (err: any) {
          console.error('Error fetching user data:', err);
          setError(err instanceof Error ? err : new Error('Failed to fetch user data'));
          toast.error('Error loading user data. Please try again.');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.error('Auth state change error:', err);
        setError(err instanceof Error ? err : new Error('Authentication error'));
        setLoading(false);
        toast.error('Authentication error. Please try again.');
      }
    );

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
