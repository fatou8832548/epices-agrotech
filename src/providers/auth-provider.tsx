import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { saveProject } from '@/lib/api/projects';
import { normalizePhone, phoneToEmail } from '@/lib/phone';
import type { SavedProject } from '@/lib/api/types';
import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  contact_email: string | null;
  credit_balance: number;
  is_active: boolean;
  role: 'user' | 'admin';
};

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, phone: string, password: string, contactEmail?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const DISABLED_MESSAGE = 'Ce compte a été désactivé. Contacte le support.';
const LEGACY_PREFIX = '@epices/mes-projets/';

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, contact_email, credit_balance, is_active, role')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

/** Envoie une seule fois les projets enregistrés localement avant la connexion à Supabase. Échecs silencieux. */
async function migrateLegacyProjects() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(LEGACY_PREFIX));
    for (const key of keys) {
      try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) continue;
        const old = JSON.parse(raw) as {
          intrants?: { name: string; quantity: string; unitPrice: string }[];
          quantiteObtenue?: string;
          marge?: string;
          quantiteVendue?: string;
        };
        const project: SavedProject = {
          inputs: (old.intrants ?? []).map((i, n) => ({ id: String(n), name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })),
          quantityObtained: old.quantiteObtenue ?? '',
          margin: old.marge ?? '1.5',
          quantitySold: old.quantiteVendue ?? '',
        };
        await saveProject(key.slice(LEGACY_PREFIX.length), project);
        await AsyncStorage.removeItem(key);
      } catch {
        /* projet non migrable (formation inconnue, projet verrouillé…) : on le garde en local */
      }
    }
  } catch {
    /* stockage inaccessible */
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const migrated = useRef(false);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      return;
    }
    try {
      const p = await fetchProfile(s.user.id);
      if (p && !p.is_active) {
        await supabase.auth.signOut();
        return;
      }
      setProfile(p);
      if (p && !migrated.current) {
        migrated.current = true;
        void migrateLegacyProjects();
      }
    } catch {
      /* réseau faible : on garde le profil précédent */
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfile(data.session).finally(() => setLoading(false));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        queryClient.clear();
      } else {
        // différé : pas d'appel Supabase directement dans le callback (risque de blocage)
        setTimeout(() => void loadProfile(s), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const signIn = useCallback(async (identifier: string, password: string) => {
    // Numéro de téléphone (cas courant) ou email (comptes existants / administrateurs)
    const id = identifier.trim();
    const phone = id.includes('@') ? null : normalizePhone(id);
    if (!id.includes('@') && !phone) throw new Error('Numéro de téléphone invalide');
    const email = phone ? phoneToEmail(phone) : id.toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const p = await fetchProfile(data.user.id);
    if (p && !p.is_active) {
      await supabase.auth.signOut();
      throw new Error(DISABLED_MESSAGE);
    }
    setProfile(p);
  }, []);

  const signUp = useCallback(async (fullName: string, phone: string, password: string, contactEmail?: string) => {
    const { error } = await supabase.functions.invoke('phone-register', {
      body: { full_name: fullName, phone, password, contact_email: contactEmail || undefined },
    });
    if (error) {
      let message = error.message;
      try {
        const body = await (error as { context?: Response }).context?.json();
        if (body?.message) message = body.message;
      } catch {
        /* corps non JSON */
      }
      throw new Error(message);
    }
    await signIn(phone, password);
  }, [signIn]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session);
  }, [loadProfile]);

  const value = useMemo(
    () => ({ session, profile, loading, signIn, signUp, signOut, refreshProfile }),
    [session, profile, loading, signIn, signUp, signOut, refreshProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
