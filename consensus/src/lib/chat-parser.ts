// Chat command parser — used by Twitch/YouTube integrations to turn
// `!vote A`, `!vote B`, `!vote tie` messages into audience-split updates.
//
// This module is transport-agnostic: a connector (Twitch IRC, YouTube LiveChat,
// Kick, WebSocket relay, etc.) pushes raw messages into `parseChatMessage()` and
// then calls the Supabase RPC or hits the API route defined at
// `/api/overlay/tally` to persist audience splits on the streamer_overlays row.

import type { VoteChoice } from "./types";

export interface ChatVote {
  username: string;
  choice: VoteChoice;
  raw: string;
}

const VOTE_PATTERN = /^!\s*vote\s+([ab]|tie|1|2)\b/i;

export function parseChatMessage(username: string, message: string): ChatVote | null {
  const trimmed = message.trim();
  const match = trimmed.match(VOTE_PATTERN);
  if (!match) return null;

  const token = match[1].toUpperCase();
  let choice: VoteChoice;
  switch (token) {
    case "A":
    case "1":
      choice = "A";
      break;
    case "B":
    case "2":
      choice = "B";
      break;
    case "TIE":
      choice = "TIE";
      break;
    default:
      return null;
  }
  return { username, choice, raw: trimmed };
}

// Simple in-memory de-duplication (one vote per username per poll session).
// A production deployment should persist this in Redis or a `chat_votes` table.
export class ChatTallySession {
  private seen = new Set<string>();
  tally: Record<VoteChoice, number> = { A: 0, B: 0, TIE: 0 };

  ingest(v: ChatVote): boolean {
    const key = v.username.toLowerCase();
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    this.tally[v.choice] += 1;
    return true;
  }

  reset() {
    this.seen.clear();
    this.tally = { A: 0, B: 0, TIE: 0 };
  }
}
