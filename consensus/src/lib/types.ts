// Shared domain types for The Consensus

export type VoteChoice = "A" | "B" | "TIE";

export interface UserProfile {
  id: string;
  username: string;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  reputation_score: number;
  is_streamer: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface Poll {
  id: string;
  title: string;
  description: string | null;
  entity_a_name: string;
  entity_a_image: string | null;
  entity_b_name: string;
  entity_b_image: string | null;
  category: string;
  rounds: number;
  status: "pending" | "upcoming" | "active" | "rejected" | "archived";
  featured: boolean;
  created_by: string | null;
  created_at: string;

  lock_deadline?: string | null;
  overall_split?: { a: number; b: number } | null;
  regional_data?: Record<string, { a: number; b: number }> | null;
  streamer_data?: { streamer: string; a_percent: number; b_percent: number }[] | null;
}

export interface PollTally {
  poll_id: string;
  total_votes: number;
  votes_a: number;
  votes_b: number;
  votes_tie: number;
}

export interface PollWithTally extends Poll {
  tally: PollTally;
}

export interface Vote {
  id: string;
  user_id: string;
  poll_id: string;
  choice: VoteChoice;
  round_details: Record<string, VoteChoice> | null;
  created_at: string;
}

export interface Comment {
  id: string;
  poll_id: string;
  user_id: string;
  parent_comment_id: string | null;
  content: string;
  upvotes: number;
  downvotes: number;
  is_flagged: boolean;
  created_at: string;
  author?: Pick<UserProfile, "id" | "username" | "avatar_url" | "reputation_score">;
  replies?: Comment[];
  my_reaction?: 1 | -1 | null;
}

export interface StreamerOverlay {
  id: string;
  streamer_id: string;
  poll_id: string | null;
  overlay_token: string;
  twitch_channel: string | null;
  youtube_channel_id: string | null;
  audience_split: { A: number; B: number; TIE: number };
  is_live: boolean;
  theme: string;
  created_at: string;
  updated_at: string;
}

export const MILESTONES = [1_000, 10_000, 100_000, 1_000_000] as const;
export type Milestone = (typeof MILESTONES)[number];

export function milestoneFor(total: number): Milestone | null {
  let reached: Milestone | null = null;
  for (const m of MILESTONES) {
    if (total >= m) reached = m;
  }
  return reached;
}
