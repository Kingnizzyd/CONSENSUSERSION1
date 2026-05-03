"use client";

import { useMemo } from "react";
import { X, Copy, Check } from "lucide-react";
import type { PollWithTally, VoteChoice } from "@/lib/types";

export function ReceiptModal({
  open,
  onClose,
  poll,
  choice,
}: {
  open: boolean;
  onClose: () => void;
  poll: PollWithTally;
  choice: VoteChoice | null;
}) {
  const pick = useMemo(() => {
    if (!choice) return "";
    if (choice === "A") return poll.entity_a_name;
    if (choice === "B") return poll.entity_b_name;
    return "Tie";
  }, [choice, poll.entity_a_name, poll.entity_b_name]);

  if (!open) return null;

  const shareText = `My ballot: ${poll.title} → ${pick} · The Consensus`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        className="absolute inset-0 bg-black/70"
        aria-label="Close"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="font-semibold">Share Ballot</div>
          <button onClick={onClose} className="btn-ghost text-sm" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="rounded-2xl overflow-hidden border border-border bg-gradient-to-br from-bg via-elevated to-bg">
            <div className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand to-rose-800 flex items-center justify-center text-white font-black text-xs">
                  TC
                </div>
                <div>
                  <div className="text-xs uppercase tracking-widest text-muted">The Consensus</div>
                  <div className="font-semibold leading-tight">Ballot Receipt</div>
                </div>
              </div>

              <div className="text-sm text-muted">Matchup</div>
              <div className="text-xl font-display font-bold tracking-tight">{poll.title}</div>

              <div className="mt-4 rounded-xl border border-border bg-surface/70 px-4 py-3">
                <div className="text-xs uppercase tracking-widest text-muted">Your pick</div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 pill bg-brand/15 text-brand border border-brand/30">
                    <Check className="w-3.5 h-3.5" /> {pick}
                  </span>
                  <span className="text-xs text-muted">· permanent poll</span>
                </div>
              </div>

              <div className="mt-4 text-xs text-muted">
                Post this on IG/X and tag your crew.
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => navigator.clipboard.writeText(shareText)}
              className="btn-primary flex-1"
            >
              <Copy className="w-4 h-4" /> Copy caption
            </button>
            <button onClick={onClose} className="btn-ghost">
              Close
            </button>
          </div>

          <div className="mt-3 text-xs text-muted font-mono break-words">{shareText}</div>
        </div>
      </div>
    </div>
  );
}

