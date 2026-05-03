import { cn, pct } from "@/lib/utils";

interface Props {
  a: number;
  b: number;
  tie: number;
  total: number;
  size?: "sm" | "md" | "lg";
  showLabels?: boolean;
  className?: string;
}

export function VoteBar({ a, b, tie, total, size = "md", showLabels = true, className }: Props) {
  const aPct = pct(a, total);
  const bPct = pct(b, total);
  const tiePct = Math.max(0, 100 - aPct - bPct);

  const h = size === "sm" ? "h-2" : size === "lg" ? "h-4" : "h-3";

  return (
    <div className={className}>
      <div className={cn("w-full flex overflow-hidden rounded-full bg-elevated", h)}>
        <div className="bg-teamA transition-all duration-500" style={{ width: `${aPct}%` }} />
        <div className="bg-neutral-500 transition-all duration-500" style={{ width: `${tiePct}%` }} />
        <div className="bg-teamB transition-all duration-500" style={{ width: `${bPct}%` }} />
      </div>
      {showLabels && (
        <div className="mt-1.5 flex justify-between text-xs font-medium">
          <span className="text-teamA">{aPct}%</span>
          {tie > 0 && <span className="text-muted">{tiePct.toFixed(1)}% tie</span>}
          <span className="text-teamB">{bPct}%</span>
        </div>
      )}
    </div>
  );
}
