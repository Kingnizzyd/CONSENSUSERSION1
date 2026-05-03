import { Newspaper, Radio } from "lucide-react";

export function NewsCarousel({ items }: { items: Array<Record<string, string>> }) {
  return (
    <section>
      <h2 className="text-sm uppercase tracking-widest text-muted mb-3">Trending News</h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {items.map((it, idx) => {
          const isLive = it.type?.toLowerCase().includes("live");
          return (
            <div
              key={`${it.title ?? "item"}-${idx}`}
              className="min-w-[280px] max-w-[320px] rounded-2xl border border-border bg-elevated/40 p-4"
            >
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted">
                {isLive ? <Radio className="w-3.5 h-3.5 text-brand" /> : <Newspaper className="w-3.5 h-3.5" />}
                <span>{it.type ?? "Update"}</span>
              </div>
              <div className="mt-2 font-semibold leading-snug">{it.title ?? ""}</div>
              {it.streamer && <div className="mt-1 text-xs text-muted">{it.streamer}</div>}
              {it.source && <div className="mt-1 text-xs text-muted">{it.source}</div>}
              {it.status && <div className="mt-2 text-xs text-brand">{it.status}</div>}
              {it.snippet && <div className="mt-2 text-xs text-muted">{it.snippet}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

