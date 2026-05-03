"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { useSession } from "@/components/SessionProvider";

export default function AuthPage() {
  const { signInWithEmail, signInWithOAuth, demoMode } = useSession();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: any) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await signInWithEmail(email);
    setSubmitting(false);
    if (error) setError(error);
    else setSent(true);
  };

  return (
    <div className="max-w-md mx-auto card p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold">Sign in</h1>
        <p className="text-sm text-muted">Cast verified votes and build your reputation.</p>
      </div>

      {demoMode && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs p-3">
          Demo mode. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable real auth.
        </div>
      )}

      <div className="grid grid-cols-1 gap-2">
        <OAuthBtn provider="google" label="Continue with Google" onClick={() => signInWithOAuth("google")} />
        <OAuthBtn provider="apple" label="Continue with Apple" onClick={() => signInWithOAuth("apple")} />
        <OAuthBtn provider="twitch" label="Continue with Twitch" onClick={() => signInWithOAuth("twitch")} />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-surface px-2 text-muted">or email</span>
        </div>
      </div>

      {sent ? (
        <div className="text-center space-y-2 py-4">
          <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400" />
          <p className="font-semibold">Magic link sent</p>
          <p className="text-sm text-muted">Check {email} and click the link to finish signing in.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="email"
              required
              value={email}
              onChange={(e: any) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="input pl-10"
            />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" disabled={submitting || !email} className="btn-primary w-full">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Send magic link
          </button>
        </form>
      )}

      <p className="text-[11px] text-muted text-center">
        By continuing, you agree to our Terms &amp; Privacy.
      </p>
    </div>
  );
}

function OAuthBtn({
  provider,
  label,
  onClick,
}: {
  provider: "google" | "apple" | "twitch";
  label: string;
  onClick: () => void;
}) {
  const icon =
    provider === "google"
      ? "G"
      : provider === "apple"
      ? ""
      : "T";
  return (
    <button onClick={onClick} className="btn-outline w-full justify-center">
      <span className="w-5 h-5 rounded bg-white text-black font-black flex items-center justify-center text-xs">
        {icon}
      </span>
      {label}
    </button>
  );
}
