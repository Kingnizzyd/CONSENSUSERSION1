import { MapPinned } from "lucide-react";
import type { Poll } from "@/lib/types";

export function RegionalHeatmap({ poll }: { poll: Poll }) {
  const data = poll.regional_data ?? null;
  const regions = data ? Object.entries(data) : [];

  return (
    <div className="card p-5 md:p-6">
      <h2 className="text-xl font-display font-bold flex items-center gap-2">
        <MapPinned className="w-5 h-5" /> Regional Heatmap
      </h2>

      {regions.length === 0 ? (
        <div className="text-sm text-muted mt-3">No regional data yet.</div>
      ) : (
        <div className="mt-4 grid gap-3">
          {regions.map(([region, split]) => (
            <div key={region} className="rounded-xl border border-border bg-elevated/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold">{region}</div>
                <div className="text-xs text-muted">{split.a}% · {split.b}%</div>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full overflow-hidden bg-bg flex">
                <div className="bg-teamA" style={{ width: `${split.a}%` }} />
                <div className="bg-teamB" style={{ width: `${split.b}%` }} />
              </div>
              <div className="mt-2 text-xs text-muted">
                {poll.entity_a_name} · {poll.entity_b_name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

