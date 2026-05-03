import { cn, initials } from "@/lib/utils";

interface Props {
  name: string;
  src?: string | null;
  side?: "A" | "B";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeMap = {
  sm: "w-8 h-8 text-xs",
  md: "w-12 h-12 text-sm",
  lg: "w-20 h-20 text-xl",
  xl: "w-28 h-28 text-2xl",
};

export function EntityAvatar({ name, src, side, size = "md", className }: Props) {
  const ring = side === "A" ? "ring-teamA/60" : side === "B" ? "ring-teamB/60" : "ring-border";
  const bg = side === "A"
    ? "bg-gradient-to-br from-blue-600 to-indigo-900"
    : side === "B"
    ? "bg-gradient-to-br from-rose-600 to-red-900"
    : "bg-gradient-to-br from-neutral-700 to-neutral-900";

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn("rounded-full object-cover ring-2", sizeMap[size], ring, className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold text-white ring-2",
        sizeMap[size],
        ring,
        bg,
        className
      )}
      aria-label={name}
    >
      {initials(name)}
    </div>
  );
}
