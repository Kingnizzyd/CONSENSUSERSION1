import Link from "next/link";
import { Flame, TrendingUp, Sparkles } from "lucide-react";
import { PollCard } from "@/components/PollCard";
import { NewsCarousel } from "@/components/NewsCarousel";
import { CreatePollEntry } from "@/components/CreatePollEntry";
import { getFeedPolls, getPollCategories } from "@/lib/queries";
import { DEMO_NEWS, isDemoMode } from "@/lib/demo-data";

export const revalidate = 30; // re-generate feed every 30s

export default async function FeedPage({
  searchParams,
}: {
  searchParams?: { category?: string };
}) {
  const category = searchParams?.category ?? "All";
  const [polls, cats] = await Promise.all([getFeedPolls({ category }), getPollCategories()]);

  const featured = polls.filter((p) => p.featured).slice(0, 3);
  const trending = polls
    .slice()
    .sort((a, b) => b.tally.total_votes - a.tally.total_votes)
    .slice(0, 10);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface via-elevated to-surface p-6 md:p-10">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 pill bg-brand/15 text-brand border border-brand/30 mb-4">
            <Sparkles className="w-3 h-3" />
            The scoreboard for cultural debates
          </div>
          <h1 className="text-3xl md:text-5xl font-display font-extrabold tracking-tight max-w-3xl">
            Every argument. Every entity.{" "}
            <span className="bg-gradient-to-r from-brand to-rose-400 bg-clip-text text-transparent">
              One consensus.
            </span>
          </h1>
          <p className="mt-3 text-muted max-w-2xl">
            Vote on battle rap, sports, music, film — anything fans argue about. No expiration dates.
            Real-time tallies. Streamer-ready overlays.
          </p>
          {isDemoMode() && (
            <p className="mt-4 text-xs text-amber-400">
              🟡 Running in <span className="font-semibold">demo mode</span> — Supabase not configured.
              Votes and comments stay on your device. Add env vars to enable real auth &amp; persistence.
            </p>
          )}
        </div>
      </section>

      {/* Category pills */}
      <nav className="flex flex-wrap gap-2">
        {cats.map((c) => (
          <Link
            key={c}
            href={c === "All" ? "/" : `/?category=${encodeURIComponent(c)}`}
            className={`pill text-sm px-3 py-1.5 ${
              category === c
                ? "bg-brand text-white border border-brand"
                : "bg-elevated text-muted border border-border hover:text-text"
            }`}
          >
            {c}
          </Link>
        ))}
      </nav>

      <CreatePollEntry categories={cats} />

      <NewsCarousel items={DEMO_NEWS} />

      {/* Featured */}
      {featured.length > 0 && (
        <section>
          <h2 className="flex items-center gap-2 text-sm uppercase tracking-widest text-muted mb-3">
            <Flame className="w-4 h-4 text-brand" /> Featured
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <PollCard key={p.id} poll={p} />
            ))}
          </div>
        </section>
      )}

      {/* Trending */}
      <section>
        <h2 className="flex items-center gap-2 text-sm uppercase tracking-widest text-muted mb-3">
          <TrendingUp className="w-4 h-4" /> Trending {category !== "All" && `· ${category}`}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {trending.map((p) => (
            <PollCard key={p.id} poll={p} />
          ))}
        </div>
      </section>

      {polls.length === 0 && (
        <div className="card p-10 text-center">
          <p className="text-muted">No polls yet in this category.</p>
        </div>
      )}
    </div>
  );
}
