import { Award, Flame, Gem, Trophy } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";
import { milestoneFor } from "@/lib/types";

interface Props {
  total: number;
  className?: string;
  compact?: boolean;
}

export function MilestoneBadge({ total, className, compact }: Props) {
  const m = milestoneFor(total);
  if (!m) return null;

  const cfg =
    m >= 1_000_000
      ? { label: "Cultural Canon", icon: Gem, color: "bg-gradient-to-r from-amber-400 to-rose-500 text-black" }
      : m >= 100_000
      ? { label: "Certified", icon: Trophy, color: "bg-gold/20 text-gold border border-gold/40" }
      : m >= 10_000
      ? { label: "Hot", icon: Flame, color: "bg-brand/20 text-brand border border-brand/40" }
      : { label: "Verified", icon: Award, color: "bg-elevated text-muted border border-border" };

  const Icon = cfg.icon;
  return (
    <span className={cn("pill", cfg.color, className)}>
      <Icon className="w-3 h-3" />
      {compact ? formatNumber(m) : `${cfg.label} · ${formatNumber(m)}+`}
    </span>
  );
}
