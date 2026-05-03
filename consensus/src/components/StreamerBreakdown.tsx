import { BarChart3 } from "lucide-react";
import type { Poll } from "@/lib/types";

export function StreamerBreakdown({ poll }: { poll: Poll }) {
  const rows = poll.streamer_data ?? [];
  return (
    <div className="card p-5 md:p-6">
      <h2 className="text-xl font-display font-bold flex items-center gap-2">
        <BarChart3 className="w-5 h-5" /> Streamer Breakdown
      </h2>

      {rows.length === 0 ? (
        <div className="text-sm text-muted mt-3">No streamer data yet.</div>
      ) : (
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.streamer} className="rounded-xl border border-border bg-elevated/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold">{r.streamer}</div>
                <div className="text-xs text-muted">{r.a_percent}% · {r.b_percent}%</div>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full overflow-hidden bg-bg flex">
                <div className="bg-teamA" style={{ width: `${r.a_percent}%` }} />
                <div className="bg-teamB" style={{ width: `${r.b_percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

