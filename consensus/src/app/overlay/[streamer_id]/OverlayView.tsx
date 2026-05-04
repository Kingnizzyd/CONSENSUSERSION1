"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { EntityAvatar } from "@/components/EntityAvatar";
import { formatNumber, pct } from "@/lib/utils";
import { isDemoMode } from "@/lib/demo-data";
import type { PollWithTally, StreamerOverlay } from "@/lib/types";

interface Props {
  overlay: StreamerOverlay | null;
  initialPoll: PollWithTally | null;
}

export function OverlayView({ overlay, initialPoll }: Props) {
  const [poll, setPoll] = useState<PollWithTally | null>(initialPoll);
  const [split, setSplit] = useState(overlay?.audience_split ?? { A: 0, B: 0, TIE: 0 });
  const [updatedAt, setUpdatedAt] = useState<string>(overlay?.updated_at ?? new Date().toISOString());
  const overlayId = overlay?.id;
  const pollId = poll?.id;
  const demoMode = isDemoMode();

  useEffect(() => {
    document.documentElement.classList.add("overlay");
    return () => document.documentElement.classList.remove("overlay");
  }, []);

  useEffect(() => {
    if (demoMode || !overlayId || !pollId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`overlay-${overlayId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votes", filter: `poll_id=eq.${pollId}` },
        async () => {
          const { data } = await supabase.from("poll_tallies").select("*").eq("poll_id", pollId).single();
          if (data) setPoll((prev) => (prev ? { ...prev, tally: data as any } : prev));
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "streamer_overlays", filter: `id=eq.${overlayId}` },
        (payload: any) => {
          if (payload.new?.audience_split) setSplit(payload.new.audience_split);
          if (payload.new?.updated_at) setUpdatedAt(payload.new.updated_at);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [demoMode, overlayId, pollId]);

  useEffect(() => {
    if (!demoMode || !overlayId || !pollId) return;
    const id = window.setInterval(() => {
      setUpdatedAt(new Date().toISOString());
      setSplit((s) => {
        const deltaA = Math.random() < 0.55 ? 1 : 0;
        const deltaB = Math.random() < 0.55 ? 1 : 0;
        const deltaT = Math.random() < 0.15 ? 1 : 0;
        return { A: s.A + deltaA, B: s.B + deltaB, TIE: s.TIE + deltaT };
      });
      setPoll((p) => {
        if (!p) return p;
        const roll = Math.random();
        const addA = roll < 0.47 ? 1 : 0;
        const addB = roll >= 0.47 && roll < 0.94 ? 1 : 0;
        const addT = roll >= 0.94 ? 1 : 0;
        return {
          ...p,
          tally: {
            ...p.tally,
            votes_a: p.tally.votes_a + addA,
            votes_b: p.tally.votes_b + addB,
            votes_tie: p.tally.votes_tie + addT,
            total_votes: p.tally.total_votes + addA + addB + addT,
          },
        };
      });
    }, 1800);
    return () => window.clearInterval(id);
  }, [demoMode, overlayId, pollId]);

  if (!overlay || !poll) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-black/70 text-white px-6 py-4 rounded-xl">Overlay is offline.</div>
      </div>
    );
  }

  const { tally } = poll;
  const aPct = pct(tally.votes_a, tally.total_votes);
  const bPct = pct(tally.votes_b, tally.total_votes);
  const audienceTotal = split.A + split.B + split.TIE;
  const aAud = pct(split.A, audienceTotal);
  const bAud = pct(split.B, audienceTotal);

  const light = (overlay.theme as any) === "light";
  const shellClass = light
    ? "rounded-3xl overflow-hidden backdrop-blur-md bg-white/85 border border-black/10 shadow-2xl"
    : "rounded-3xl overflow-hidden backdrop-blur-md bg-black/60 border border-white/10 shadow-2xl";
  const text = light ? "text-black" : "text-white";
  const muted = light ? "text-black/60" : "text-white/60";
  const faint = light ? "text-black/50" : "text-white/50";

  return (
    <div className="min-h-screen p-10 flex items-end">
      <div className="w-full max-w-[1600px] mx-auto">
        <div className={shellClass}>
          <div className="flex items-center justify-between px-6 pt-5">
            <div className={"flex items-center gap-2 " + text}>
              <span className="live-dot" />
              <span className="text-xs uppercase tracking-widest font-bold">Live Consensus</span>
            </div>
            <div className={"text-xs uppercase tracking-widest " + muted}>
              {overlay.twitch_channel ? `twitch.tv/${overlay.twitch_channel}` : "theconsensus.app"}
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center justify-between gap-4 mb-2">
              <div className={"text-sm font-medium truncate " + (light ? "text-black/80" : "text-white/80")}>
                {poll.title}
              </div>
              <div
                className={
                  "pill border " +
                  (light
                    ? "bg-black/5 text-black/70 border-black/10"
                    : "bg-white/10 text-white/70 border-white/15")
                }
              >
                {poll.category}
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6">
              <div className="flex items-center gap-3">
                <EntityAvatar name={poll.entity_a_name} src={poll.entity_a_image} side="A" size="md" />
                <div className="min-w-0">
                  <div className={"font-bold truncate " + text}>{poll.entity_a_name}</div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-teamA font-semibold">{aPct}% global</span>
                    <span className={muted}>{aAud}% chat</span>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <div className={"text-4xl font-black leading-none " + text}>{aPct}% · {bPct}%</div>
                <div className={"text-[10px] uppercase tracking-widest mt-1 " + faint}>
                  {formatNumber(tally.total_votes)} global votes
                </div>
              </div>

              <div className="flex items-center gap-3 justify-end">
                <div className="min-w-0 text-right">
                  <div className={"font-bold truncate " + text}>{poll.entity_b_name}</div>
                  <div className="flex items-center gap-3 text-xs justify-end">
                    <span className={muted}>{bAud}% chat</span>
                    <span className="text-teamB font-semibold">{bPct}% global</span>
                  </div>
                </div>
                <EntityAvatar name={poll.entity_b_name} src={poll.entity_b_image} side="B" size="md" />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Bar label="Global" a={aPct} b={bPct} />
              {audienceTotal > 0 && <Bar label="Chat" a={aAud} b={bAud} />}
            </div>

            <div className={"mt-3 flex items-center justify-center gap-1 text-[11px] " + muted}>
              Vote in chat: <code className={"font-mono " + text}>!vote A</code> <span>·</span>{" "}
              <code className={"font-mono " + text}>!vote B</code> <span>·</span>{" "}
              <code className={"font-mono " + text}>!vote tie</code>
            </div>

            <div className={"mt-2 flex items-center justify-between text-[10px] uppercase tracking-widest " + faint}>
              <span>{overlay.is_live ? "LIVE" : "OFFLINE"}</span>
              <span>Updated {new Date(updatedAt).toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Bar({ label, a, b }: { label: string; a: number; b: number }) {
  const tie = Math.max(0, 100 - a - b);
  return (
    <div>
      <div className="flex justify-between text-[10px] uppercase tracking-widest text-white/50 mb-1">
        <span>{label}</span>
        <span>
          {a}% · {b}%
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/10 flex">
        <div className="bg-teamA transition-all duration-700" style={{ width: `${a}%` }} />
        <div className="bg-white/30 transition-all duration-700" style={{ width: `${tie}%` }} />
        <div className="bg-teamB transition-all duration-700" style={{ width: `${b}%` }} />
      </div>
    </div>
  );
}

