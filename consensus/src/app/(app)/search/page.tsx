import Link from "next/link";
import { Search } from "lucide-react";
import { PollCard } from "@/components/PollCard";
import { searchPolls, getFeedPolls } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const q = searchParams?.q?.trim() ?? "";
  const results = q ? await searchPolls(q) : await getFeedPolls({ limit: 20 });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <form className="relative" action="/search" method="get">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted pointer-events-none" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search battles, entities, categories..."
          autoFocus
          className="input pl-12 text-lg"
        />
      </form>

      {q && (
        <p className="text-sm text-muted">
          {results.length} result{results.length === 1 ? "" : "s"} for{" "}
          <span className="text-text font-semibold">&ldquo;{q}&rdquo;</span>
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {results.map((p) => (
          <PollCard key={p.id} poll={p} />
        ))}
      </div>

      {q && results.length === 0 && (
        <div className="card p-10 text-center space-y-3">
          <p className="text-muted">Nothing matches &ldquo;{q}&rdquo; yet.</p>
          <Link href="/" className="btn-ghost inline-flex text-sm">Back to feed</Link>
        </div>
      )}
    </div>
  );
}
