import Link from "next/link";
import { Trophy, Users } from "lucide-react";
import { EntityAvatar } from "@/components/EntityAvatar";
import { MilestoneBadge } from "@/components/MilestoneBadge";
import { VoteBar } from "@/components/VoteBar";
import { getLeaderboard } from "@/lib/queries";
import { formatNumber } from "@/lib/utils";

export const revalidate = 60;

export default async function LeaderboardPage() {
  const polls = await getLeaderboard(50);
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="w-7 h-7 text-gold" />
        <div>
          <h1 className="text-2xl font-display font-bold">Leaderboard</h1>
          <p className="text-sm text-muted">Polls ranked by total verified votes.</p>
        </div>
      </div>

      <ol className="space-y-2">
        {polls.map((p, i) => (
          <li key={p.id}>
            <Link
              href={`/poll/${p.id}`}
              className="card card-hover p-4 flex items-center gap-4"
            >
              <div className="w-8 text-center text-xl font-display font-black text-muted">
                {i + 1}
              </div>
              <div className="flex items-center gap-2">
                <EntityAvatar name={p.entity_a_name} src={p.entity_a_image} side="A" size="sm" />
                <EntityAvatar name={p.entity_b_name} src={p.entity_b_image} side="B" size="sm" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{p.title}</div>
                <div className="text-xs text-muted">{p.category}</div>
                <div className="mt-1.5 max-w-sm">
                  <VoteBar
                    a={p.tally.votes_a}
                    b={p.tally.votes_b}
                    tie={p.tally.votes_tie}
                    total={p.tally.total_votes}
                    size="sm"
                    showLabels={false}
                  />
                </div>
              </div>
              <div className="text-right space-y-1">
                <div className="text-lg font-bold flex items-center gap-1 justify-end">
                  <Users className="w-4 h-4 text-muted" />
                  {formatNumber(p.tally.total_votes)}
                </div>
                <MilestoneBadge total={p.tally.total_votes} compact />
              </div>
            </Link>
          </li>
        ))}
      </ol>

      {polls.length === 0 && (
        <div className="card p-10 text-center text-muted">No polls to rank yet.</div>
      )}
    </div>
  );
}
