"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, MessageSquare, BarChart3, MapPinned } from "lucide-react";
import type { Comment, PollWithTally } from "@/lib/types";
import { cn } from "@/lib/utils";
import { VotePanel } from "@/components/VotePanel";
import { CommentSection } from "@/components/CommentSection";
import { StreamerBreakdown } from "@/components/StreamerBreakdown";
import { RegionalHeatmap } from "@/components/RegionalHeatmap";

type TabKey = "voting" | "community" | "streamers" | "heatmap";

export function PollArena({ poll, initialComments }: { poll: PollWithTally; initialComments: Comment[] }) {
  const tabs = useMemo(
    () =>
      [
        { key: "voting" as const, label: "Voting", icon: SlidersHorizontal },
        { key: "community" as const, label: "Community", icon: MessageSquare },
        { key: "streamers" as const, label: "Streamer Breakdown", icon: BarChart3 },
        { key: "heatmap" as const, label: "Regional Heatmap", icon: MapPinned },
      ] as const,
    []
  );

  const [tab, setTab] = useState<TabKey>("voting");

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-30 bg-bg/85 backdrop-blur-xl border border-border rounded-2xl px-3 py-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "px-3 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors",
                  active ? "bg-elevated text-text" : "text-muted hover:text-text hover:bg-elevated/60"
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "voting" && <VotePanel poll={poll} />}
      {tab === "community" && <CommentSection pollId={poll.id} initialComments={initialComments} />}
      {tab === "streamers" && <StreamerBreakdown poll={poll} />}
      {tab === "heatmap" && <RegionalHeatmap poll={poll} />}
    </div>
  );
}

