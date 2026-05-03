// Server-side data access for Polls / Comments.
// Falls back to DEMO_POLLS when Supabase env is unconfigured so the app
// remains fully navigable out of the box.

import { createClient } from "./supabase/server";
import { DEMO_POLLS, DEMO_COMMENTS, isDemoMode } from "./demo-data";
import type { Poll, PollTally, PollWithTally, Comment } from "./types";

export async function getFeedPolls(opts?: { category?: string; limit?: number }): Promise<PollWithTally[]> {
  if (isDemoMode()) {
    let list = DEMO_POLLS.filter((p) => p.status === "active" || p.status === "upcoming");
    if (opts?.category && opts.category !== "All") {
      list = list.filter((p) => p.category === opts.category);
    }
    return list.slice(0, opts?.limit ?? 50);
  }

  const supabase = createClient();
  let q = supabase
    .from("polls")
    .select("*")
    .in("status", ["active", "upcoming"])
    .order("created_at", { ascending: false });
  if (opts?.category && opts.category !== "All") q = q.eq("category", opts.category);
  if (opts?.limit) q = q.limit(opts.limit);

  const { data: polls, error } = await q;
  if (error || !polls) return [];

  const ids = polls.map((p: Poll) => p.id);
  const { data: tallies } = await supabase.from("poll_tallies").select("*").in("poll_id", ids);
  const tallyMap = new Map<string, PollTally>((tallies ?? []).map((t: PollTally) => [t.poll_id, t]));

  return polls.map((p: Poll) => ({
    ...p,
    tally: tallyMap.get(p.id) ?? { poll_id: p.id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
  }));
}

export async function getPollById(id: string): Promise<PollWithTally | null> {
  if (isDemoMode()) return DEMO_POLLS.find((p) => p.id === id) ?? null;

  const supabase = createClient();
  const { data: poll } = await supabase.from("polls").select("*").eq("id", id).single();
  if (!poll) return null;
  const { data: tally } = await supabase.from("poll_tallies").select("*").eq("poll_id", id).single();
  return {
    ...(poll as Poll),
    tally: (tally as PollTally) ?? { poll_id: id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
  };
}

export async function getPollCategories(): Promise<string[]> {
  const polls = await getFeedPolls({ limit: 500 });
  const cats = new Set<string>(polls.map((p) => p.category));
  return ["All", ...Array.from(cats).sort()];
}

export async function getCommentsForPoll(pollId: string): Promise<Comment[]> {
  if (isDemoMode()) return DEMO_COMMENTS[pollId] ?? [];

  const supabase = createClient();
  const { data: rows } = await supabase
    .from("comments")
    .select("*, author:users!comments_user_id_fkey(id,username,avatar_url,reputation_score)")
    .eq("poll_id", pollId)
    .order("created_at", { ascending: true });
  if (!rows) return [];

  // Build threaded tree from flat list
  const map = new Map<string, Comment>();
  const roots: Comment[] = [];
  for (const r of rows as Comment[]) {
    map.set(r.id, { ...r, replies: [] });
  }
  for (const c of map.values()) {
    if (c.parent_comment_id && map.has(c.parent_comment_id)) {
      map.get(c.parent_comment_id)!.replies!.push(c);
    } else {
      roots.push(c);
    }
  }
  // Hot comments first at root level
  roots.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
  return roots;
}

export async function getLeaderboard(limit = 20) {
  const polls = await getFeedPolls({ limit: 500 });
  return polls
    .slice()
    .sort((a, b) => b.tally.total_votes - a.tally.total_votes)
    .slice(0, limit);
}

export async function searchPolls(query: string): Promise<PollWithTally[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  if (isDemoMode()) {
    return DEMO_POLLS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.entity_a_name.toLowerCase().includes(q) ||
        p.entity_b_name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }
  const supabase = createClient();
  const { data } = await supabase
    .from("polls")
    .select("*")
    .or(`title.ilike.%${q}%,entity_a_name.ilike.%${q}%,entity_b_name.ilike.%${q}%,category.ilike.%${q}%`)
    .limit(50);
  const polls = (data as Poll[]) ?? [];
  const ids = polls.map((p) => p.id);
  const { data: tallies } = await supabase.from("poll_tallies").select("*").in("poll_id", ids);
  const tallyMap = new Map<string, PollTally>((tallies ?? []).map((t: PollTally) => [t.poll_id, t]));
  return polls.map((p) => ({
    ...p,
    tally: tallyMap.get(p.id) ?? { poll_id: p.id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
  }));
}
