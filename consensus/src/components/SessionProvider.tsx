"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/demo-data";

interface SessionCtx {
  user: User | null;
  loading: boolean;
  demoMode: boolean;
  signInWithEmail: (email: string) => Promise<{ error?: string }>;
  signInWithOAuth: (provider: "google" | "apple" | "twitch") => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<SessionCtx | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const demoMode = isDemoMode();

  useEffect(() => {
    if (demoMode) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [demoMode]);

  const signInWithEmail = useCallback(async (email: string) => {
    if (demoMode) return { error: "Demo mode — configure Supabase env to sign in." };
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo:
          (process.env.NEXT_PUBLIC_SITE_URL ?? (typeof window !== "undefined" ? window.location.origin : "")) +
          "/auth/callback",
      },
    });
    return { error: error?.message };
  }, [demoMode]);

  const signInWithOAuth = useCallback(async (provider: "google" | "apple" | "twitch") => {
    if (demoMode) return;
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo:
          (process.env.NEXT_PUBLIC_SITE_URL ?? (typeof window !== "undefined" ? window.location.origin : "")) +
          "/auth/callback",
      },
    });
  }, [demoMode]);

  const signOut = useCallback(async () => {
    if (demoMode) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  }, [demoMode]);

  return (
    <Ctx.Provider value={{ user, loading, demoMode, signInWithEmail, signInWithOAuth, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSession() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSession must be used inside <SessionProvider>");
  return c;
}
