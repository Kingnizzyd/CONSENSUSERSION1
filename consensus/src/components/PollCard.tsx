import Link from "next/link";
import { Lock, MessageSquare, Users } from "lucide-react";
import { EntityAvatar } from "./EntityAvatar";
import { MilestoneBadge } from "./MilestoneBadge";
import { VoteBar } from "./VoteBar";
import { formatNumber, timeAgo } from "@/lib/utils";
import type { PollWithTally } from "@/lib/types";

export function PollCard({ poll, href }: { poll: PollWithTally; href?: string | null }) {
  const { tally } = poll;
  const isUpcoming = poll.status === "upcoming";
  const body = (
    <div className="card card-hover p-5 block group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="pill bg-elevated text-muted border border-border">{poll.category}</span>
          {isUpcoming && (
            <span className="pill bg-elevated text-muted border border-border inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Upcoming
            </span>
          )}
          {poll.featured && (
            <span className="pill bg-brand/15 text-brand border border-brand/30">Featured</span>
          )}
          <MilestoneBadge total={tally.total_votes} compact />
        </div>
        <span className="text-xs text-muted">{timeAgo(poll.created_at)}</span>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <EntityAvatar name={poll.entity_a_name} src={poll.entity_a_image} side="A" size="md" />
          <div className="min-w-0">
            <div className="font-semibold truncate">{poll.entity_a_name}</div>
            <div className="text-xs text-teamA">Entity A</div>
          </div>
        </div>
        <div className="text-xs font-black text-muted tracking-widest">VS</div>
        <div className="flex-1 flex items-center gap-3 justify-end min-w-0">
          <div className="min-w-0 text-right">
            <div className="font-semibold truncate">{poll.entity_b_name}</div>
            <div className="text-xs text-teamB">Entity B</div>
          </div>
          <EntityAvatar name={poll.entity_b_name} src={poll.entity_b_image} side="B" size="md" />
        </div>
      </div>

      {!isUpcoming && (
        <VoteBar a={tally.votes_a} b={tally.votes_b} tie={tally.votes_tie} total={tally.total_votes} />
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          {isUpcoming ? "Predictions open" : `${formatNumber(tally.total_votes)} votes`}
        </span>
        <span className="flex items-center gap-1.5 group-hover:text-brand transition-colors">
          <MessageSquare className="w-3.5 h-3.5" />
          {isUpcoming ? "Lock a prediction" : "Join the debate"}
        </span>
      </div>
    </div>
  );

  if (href === null) {
    return body;
  }

  return (
    <Link href={href ?? `/poll/${poll.id}`}>{body}</Link>
  );
}
