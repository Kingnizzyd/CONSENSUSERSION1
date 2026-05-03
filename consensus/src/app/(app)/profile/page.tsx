"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User as UserIcon, Award, Star, LogIn, Shield } from "lucide-react";
import { useSession } from "@/components/SessionProvider";
import { createClient } from "@/lib/supabase/client";
import type { UserProfile, Vote, Poll } from "@/lib/types";
import { formatNumber, initials, timeAgo } from "@/lib/utils";
import { DEMO_USER } from "@/lib/demo-data";

export default function ProfilePage() {
  const { user, loading, demoMode } = useSession();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [voteHistory, setVoteHistory] = useState<(Vote & { poll: Poll })[]>([]);

  useEffect(() => {
    if (demoMode) {
      setProfile(DEMO_USER);
      return;
    }
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const [{ data: p }, { data: v }] = await Promise.all([
        supabase.from("users").select("*").eq("id", user.id).single(),
        supabase
          .from("votes")
          .select("*, poll:polls(*)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      setProfile((p as UserProfile) ?? null);
      setVoteHistory((v as any) ?? []);
    })();
  }, [user, demoMode]);

  if (loading) {
    return <div className="text-center text-muted py-20">Loading…</div>;
  }

  if (!user && !demoMode) {
    return (
      <div className="max-w-md mx-auto card p-8 text-center space-y-4">
        <UserIcon className="w-12 h-12 mx-auto text-muted" />
        <h1 className="text-xl font-display font-bold">Sign in to view your profile</h1>
        <p className="text-sm text-muted">
          Track your votes, climb the reputation ladder, and unlock creator tools.
        </p>
        <Link href="/auth" className="btn-primary inline-flex">
          <LogIn className="w-4 h-4" /> Sign in
        </Link>
      </div>
    );
  }

  const displayName = profile?.username ?? user?.email?.split("@")[0] ?? "you";
  const rep = profile?.reputation_score ?? 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="card p-6 flex items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand to-rose-800 flex items-center justify-center text-2xl font-black ring-2 ring-brand/40">
          {initials(displayName)}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold">@{displayName}</h1>
          <p className="text-sm text-muted">{user?.email ?? "demo session"}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="pill bg-gold/15 text-gold border border-gold/30">
              <Star className="w-3 h-3" /> {formatNumber(rep)} rep
            </span>
            {profile?.is_streamer && (
              <span className="pill bg-brand/15 text-brand border border-brand/30">
                <Award className="w-3 h-3" /> Verified Streamer
              </span>
            )}
            {profile?.is_admin && (
              <Link
                href="/admin/pending-polls"
                className="pill bg-elevated text-muted border border-border hover:text-text inline-flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" /> Admin
              </Link>
            )}
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-sm uppercase tracking-widest text-muted mb-3">Recent votes</h2>
        {voteHistory.length === 0 ? (
          <div className="card p-6 text-sm text-muted text-center">
            {demoMode ? "Demo mode — no persistent vote history." : "You haven’t cast any votes yet."}
          </div>
        ) : (
          <ul className="space-y-2">
            {voteHistory.map((v) => (
              <li key={v.id}>
                <Link
                  href={`/poll/${v.poll_id}`}
                  className="card card-hover p-4 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{v.poll?.title}</div>
                    <div className="text-xs text-muted">
                      Voted{" "}
                      <span className="text-text font-medium">
                        {v.choice === "A"
                          ? v.poll?.entity_a_name
                          : v.choice === "B"
                          ? v.poll?.entity_b_name
                          : "Tie"}
                      </span>{" "}
                      · {timeAgo(v.created_at)}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
