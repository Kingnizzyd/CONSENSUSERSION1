import { OverlayView } from "./OverlayView";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, DEMO_POLLS } from "@/lib/demo-data";
import type { PollWithTally, StreamerOverlay } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OverlayPage({ params }: { params: { streamer_id: string } }) {
  let overlay: StreamerOverlay | null = null;
  let poll: PollWithTally | null = null;

  if (isDemoMode()) {
    poll = DEMO_POLLS[0] ?? null;
    if (poll) {
      overlay = {
        id: "demo",
        streamer_id: params.streamer_id,
        poll_id: poll.id,
        overlay_token: "demo-token",
        twitch_channel: "demo_streamer",
        youtube_channel_id: null,
        audience_split: { A: 312, B: 188, TIE: 14 },
        is_live: true,
        theme: "dark",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
  } else {
    const supabase = createClient();
    const { data: o } = await supabase
      .from("streamer_overlays")
      .select("*")
      .eq("streamer_id", params.streamer_id)
      .eq("is_live", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    overlay = (o as StreamerOverlay) ?? null;

    if (overlay?.poll_id) {
      const { data: p } = await supabase.from("polls").select("*").eq("id", overlay.poll_id).single();
      const { data: t } = await supabase.from("poll_tallies").select("*").eq("poll_id", overlay.poll_id).single();
      if (p) {
        poll = {
          ...(p as any),
          tally: t ?? { poll_id: overlay.poll_id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
        };
      }
    }
  }

  return <OverlayView overlay={overlay} initialPoll={poll} />;
}

export const metadata = {
  title: "Consensus Overlay",
};

