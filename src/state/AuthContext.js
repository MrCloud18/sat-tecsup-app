import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { registerAndSavePushToken } from '../lib/pushTokens';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const ROLE_KEY = 'sat.role';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [pushTokenSavedFor, setPushTokenSavedFor] = useState(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(ROLE_KEY)
      .then((val) => {
        if (val) setRole(val);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const userId = session?.user?.id ?? null;
    if (!userId) return;
    if (pushTokenSavedFor === userId) return;

    registerAndSavePushToken(userId)
      .then(() => {
        setPushTokenSavedFor(userId);
      })
      .catch(() => {
        // El registro del push token es opcional; no debe interrumpir el flujo de la app.
      });
  }, [pushTokenSavedFor, session?.user?.id]);

  const value = useMemo(() => {
    const userId = session?.user?.id ?? null;
    return {
      session,
      userId,
      loading,
      role,
      setRole: async (nextRole) => {
        if (nextRole == null) {
          setRole(null);
          await AsyncStorage.removeItem(ROLE_KEY);
          return;
        }
        setRole(nextRole);
        await AsyncStorage.setItem(ROLE_KEY, String(nextRole));
      },
      signOut: async () => {
        await AsyncStorage.removeItem(ROLE_KEY);
        setRole(null);
        await supabase.auth.signOut();
      },
    };
  }, [loading, role, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
