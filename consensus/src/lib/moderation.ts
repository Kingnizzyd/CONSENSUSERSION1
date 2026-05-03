// Lightweight profanity / hate-speech filter.
// This is intentionally conservative and naïve — meant as a first pass.
// Real moderation should layer: Perspective API, OpenAI moderation, or a
// managed SaaS, plus human review via the reports queue.

const BANNED = [
  // slurs & explicit hate terms (redacted stubs — replace with real list server-side)
  "n-word", "f-slur", "r-slur",
  // common profanity roots (matched as whole word + variants)
  "fuck", "shit", "bitch", "asshole", "cunt", "dick", "pussy",
];

export interface ModerationResult {
  clean: boolean;
  reason?: string;
  masked: string;
}

export function moderateText(input: string): ModerationResult {
  const lower = input.toLowerCase();
  let masked = input;
  let hit: string | null = null;

  for (const word of BANNED) {
    const re = new RegExp(`\\b${escapeRegex(word)}\\b`, "gi");
    if (re.test(lower)) {
      hit = word;
      masked = masked.replace(re, (m) => "*".repeat(m.length));
    }
  }

  if (hit) {
    return { clean: false, reason: `contains filtered term: ${hit}`, masked };
  }
  return { clean: true, masked };
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
