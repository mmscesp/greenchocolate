'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { usePathname, useRouter } from 'next/navigation';
import {
  getAuthCallbackUrl,
  getLocalizedHomePath,
  resolveLocale,
} from '@/lib/auth-urls';

// Types for the auth context
interface Profile {
  id: string;
  authId: string;
  email: string;
  displayName: string | null;
  bio?: string | null;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN' | 'CLUB_ADMIN';
  tier?: string;
  isVerified?: boolean;
  hasCompletedOnboarding: boolean;
  managedClubId?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    lang: string,
    metadata?: Record<string, string>,
    redirectPath?: string | null
  ) => Promise<{ error: Error | null, needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Performance: the Supabase SDK (~200 KB) and sonner are loaded on demand, not in every page's
// initial bundle. Anonymous visitors (no Supabase auth cookie) never download the SDK unless they
// sign in / sign up.
let browserClientPromise: Promise<SupabaseClient> | null = null;

function getSupabaseBrowserClient(): Promise<SupabaseClient> {
  browserClientPromise ??= import('@supabase/ssr').then(({ createBrowserClient }) =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );
  return browserClientPromise;
}

/** @supabase/ssr keeps the session in `sb-<project>-auth-token` cookies (possibly chunked `.0`, `.1`). */
function hasSupabaseAuthCookie(): boolean {
  return typeof document !== 'undefined' && /(?:^|;\s*)sb-[^=;]+-auth-token/.test(document.cookie);
}

type ToastKind = 'success' | 'error' | 'info';
const toast: Record<ToastKind, (message: string) => void> = {
  success: (message) => void import('sonner').then((mod) => mod.toast.success(message)),
  error: (message) => void import('sonner').then((mod) => mod.toast.error(message)),
  info: (message) => void import('sonner').then((mod) => mod.toast.info(message)),
};

async function createSupabaseVerificationClient() {
  const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}

function getCurrentLocale() {
  if (typeof window === 'undefined') {
    return resolveLocale(null);
  }

  return resolveLocale(window.location.pathname.split('/')[1] ?? null);
}

function buildFallbackUser(profile: Profile): User {
  return {
    id: profile.authId,
    aud: 'authenticated',
    role: 'authenticated',
    email: profile.email,
    email_confirmed_at: profile.createdAt,
    phone: '',
    confirmed_at: profile.createdAt,
    last_sign_in_at: profile.updatedAt,
    app_metadata: {},
    user_metadata: {
      full_name: profile.displayName ?? undefined,
      role: profile.role,
    },
    identities: [],
    created_at: profile.createdAt,
    updated_at: profile.updatedAt,
    is_anonymous: false,
  } as User;
}

async function logAuthEvent(operation: string, status: 'success' | 'failed', metadata?: Record<string, unknown>) {
  try {
    await fetch('/api/auth/audit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ operation, status, metadata }),
    });
  } catch (error) {
    console.error('Failed to log auth event:', error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  // Set once the SDK is loaded and the auth-state subscription is live.
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);
  const isMountedRef = useRef(true);

  // Fetch user profile from our API
  const fetchProfile = async (): Promise<Profile | null> => {
    try {
      const response = await fetch('/api/profile/me', {
        cache: 'no-store',
      });
      if (response.ok) {
        const data = await response.json();
        return data.profile;
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
    return null;
  };

  const handleAuthStateChange = useCallback(async (event: string, currentSession: Session | null) => {
    setSession(currentSession);
    setUser(currentSession?.user ?? null);
    setLoading(true);

    if (currentSession?.user) {
      const userProfile = await fetchProfile();
      setProfile(userProfile);

      // Show toast on sign in
      if (event === 'SIGNED_IN') {
        toast.success('Welcome back!');
      }
    } else {
      setProfile(null);

      // Show toast on sign out
      if (event === 'SIGNED_OUT') {
        toast.info('You have been signed out');
      }
    }

    setLoading(false);

    // Handle password recovery
    if (event === 'PASSWORD_RECOVERY') {
      toast.info('Please enter your new password');
    }
  }, []);

  /** Loads the Supabase SDK (once) and subscribes to auth state changes. */
  const getSupabase = useCallback(async (): Promise<SupabaseClient> => {
    const client = await getSupabaseBrowserClient();
    if (!subscriptionRef.current && isMountedRef.current) {
      const { data } = client.auth.onAuthStateChange((event, currentSession) => {
        void handleAuthStateChange(event, currentSession);
      });
      subscriptionRef.current = data.subscription;
    }
    return client;
  }, [handleAuthStateChange]);

  const syncProfileFromServer = useCallback(async () => {
    if (!subscriptionRef.current && !hasSupabaseAuthCookie()) {
      // Anonymous visitor and the SDK was never needed: nothing to sync.
      setSession(null);
      setUser(null);
      setProfile(null);
      return;
    }

    const supabase = await getSupabase();
    const {
      data: { session: refreshedSession },
    } = await supabase.auth.getSession();

    setSession(refreshedSession);
    setUser(refreshedSession?.user ?? null);

    if (!refreshedSession?.user) {
      setProfile(null);
      return;
    }

    const userProfile = await fetchProfile();

    if (userProfile) {
      setProfile(userProfile);
      setUser((currentUser) => currentUser ?? buildFallbackUser(userProfile));
      return;
    }

    setProfile(null);
  }, [getSupabase]);

  // Initialize auth state
  useEffect(() => {
    let isMounted = true;
    isMountedRef.current = true;

    const initializeAuth = async () => {
      try {
        if (!hasSupabaseAuthCookie()) {
          // No session cookie: signed out. Skip loading the SDK until sign-in / sign-up needs it.
          return;
        }
        const supabase = await getSupabase();
        if (!isMounted) return;
        // Get initial session
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!isMounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          const userProfile = await fetchProfile();
          if (!isMounted) return;
          setProfile(userProfile);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
      isMountedRef.current = false;
      subscriptionRef.current?.unsubscribe();
      subscriptionRef.current = null;
    };
  }, [getSupabase]);

  useEffect(() => {
    void syncProfileFromServer();
  }, [pathname, syncProfileFromServer]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') {
        return;
      }

      void syncProfileFromServer();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [syncProfileFromServer]);

  // Sign in with email and password
  const signIn = async (email: string, password: string): Promise<{ error: Error | null }> => {
    try {
      const { error } = await (await getSupabase()).auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast.error(error.message);
        await logAuthEvent('SIGN_IN_CLIENT', 'failed');
        return { error: new Error(error.message) };
      }

      router.refresh();
      await logAuthEvent('SIGN_IN_CLIENT', 'success');
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error signing in';
      toast.error(message);
      await logAuthEvent('SIGN_IN_CLIENT', 'failed');
      return { error: new Error(message) };
    }
  };

  // Sign up with email and password
  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    lang: string,
    metadata?: Record<string, string>,
    redirectPath?: string | null
  ): Promise<{ error: Error | null, needsEmailConfirmation?: boolean }> => {
    try {
      const { error, data } = await (await getSupabase()).auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            ...metadata,
          },
          emailRedirectTo: getAuthCallbackUrl(lang, redirectPath, window.location.origin),
        },
      });

      if (error) {
        toast.error(error.message);
        await logAuthEvent('SIGN_UP_CLIENT', 'failed');
        return { error: new Error(error.message) };
      }

      // Check if email confirmation is required
      if (!data.session) {
        toast.success('Please check your email for verification');
        await logAuthEvent('SIGN_UP_CLIENT', 'success', { emailConfirmationRequired: true });
        return { error: null, needsEmailConfirmation: true };
      }

      router.refresh();
      await logAuthEvent('SIGN_UP_CLIENT', 'success', { emailConfirmationRequired: false });
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error creating account';
      toast.error(message);
      await logAuthEvent('SIGN_UP_CLIENT', 'failed');
      return { error: new Error(message) };
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      await (await getSupabase()).auth.signOut();
      router.refresh();
      router.push(getLocalizedHomePath(getCurrentLocale()));
      await logAuthEvent('SIGN_OUT_CLIENT', 'success');
    } catch (error) {
      console.error('Error signing out:', error);
      await logAuthEvent('SIGN_OUT_CLIENT', 'failed');
    }
  };

  // Update password (after reset)
  const updatePassword = async (newPassword: string): Promise<{ error: Error | null }> => {
    try {
      // Loaded on demand: keeps zod out of every page's initial bundle.
      const { passwordSchema } = await import('@/lib/auth-password-policy');
      const validation = passwordSchema.safeParse(newPassword);
      if (!validation.success) {
        const message = validation.error.errors[0]?.message || 'Password does not meet security requirements';
        toast.error(message);
        await logAuthEvent('UPDATE_PASSWORD_CLIENT', 'failed', { reason: 'policy_validation' });
        return { error: new Error(message) };
      }

      const { error } = await (await getSupabase()).auth.updateUser({
        password: newPassword,
      });

      if (error) {
        toast.error(error.message);
        await logAuthEvent('UPDATE_PASSWORD_CLIENT', 'failed');
        return { error: new Error(error.message) };
      }

      toast.success('Password updated successfully');
      await logAuthEvent('UPDATE_PASSWORD_CLIENT', 'success');
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error updating password';
      toast.error(message);
      await logAuthEvent('UPDATE_PASSWORD_CLIENT', 'failed');
      return { error: new Error(message) };
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ error: Error | null }> => {
    try {
      if (!user?.email) {
        return { error: new Error('You must be signed in to change your password') };
      }

      // Loaded on demand: keeps zod out of every page's initial bundle.
      const { passwordSchema } = await import('@/lib/auth-password-policy');
      const validation = passwordSchema.safeParse(newPassword);
      if (!validation.success) {
        const message = validation.error.errors[0]?.message || 'Password does not meet security requirements';
        toast.error(message);
        await logAuthEvent('CHANGE_PASSWORD_CLIENT', 'failed', { reason: 'policy_validation' });
        return { error: new Error(message) };
      }

      const verificationClient = await createSupabaseVerificationClient();
      const { error: verifyError } = await verificationClient.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      await verificationClient.auth.signOut();

      if (verifyError) {
        toast.error(verifyError.message);
        await logAuthEvent('CHANGE_PASSWORD_CLIENT', 'failed', { reason: 'invalid_current_password' });
        return { error: new Error(verifyError.message) };
      }

      const { error } = await (await getSupabase()).auth.updateUser({
        password: newPassword,
      });

      if (error) {
        toast.error(error.message);
        await logAuthEvent('CHANGE_PASSWORD_CLIENT', 'failed', { reason: 'update_failed' });
        return { error: new Error(error.message) };
      }

      toast.success('Password updated successfully');
      await logAuthEvent('CHANGE_PASSWORD_CLIENT', 'success');
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error updating password';
      toast.error(message);
      await logAuthEvent('CHANGE_PASSWORD_CLIENT', 'failed', { reason: 'exception' });
      return { error: new Error(message) };
    }
  };

  // Refresh profile data
  const refreshProfile = async () => {
    if (user) {
      const userProfile = await fetchProfile();
      setProfile(userProfile);
    }
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    updatePassword,
    changePassword,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
