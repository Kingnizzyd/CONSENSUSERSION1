import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { parseChatMessage } from "@/lib/chat-parser";

/**
 * POST /api/overlay/tally
 *
 * Called by a streamer's chat-bot relay (Twitch IRC, YouTube LiveChat poll, etc.)
 * to push either pre-aggregated audience splits or a single chat message that we
 * parse server-side. The request is authorized with the overlay's secret token.
 *
 * Request body:
 *   {
 *     "overlay_token": "hex-token",
 *     // Either:
 *     "split": { "A": 312, "B": 188, "TIE": 14 },
 *     // …or:
 *     "message": { "username": "viewer123", "text": "!vote A" }
 *   }
 */
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const token = body?.overlay_token;
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "overlay_token required" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: overlay } = await supabase
    .from("streamer_overlays")
    .select("*")
    .eq("overlay_token", token)
    .single();

  if (!overlay) {
    return NextResponse.json({ error: "invalid token" }, { status: 401 });
  }

  let nextSplit = overlay.audience_split as { A: number; B: number; TIE: number };

  if (body.split) {
    nextSplit = {
      A: Number(body.split.A) || 0,
      B: Number(body.split.B) || 0,
      TIE: Number(body.split.TIE) || 0,
    };
  } else if (body.message) {
    const parsed = parseChatMessage(
      String(body.message.username ?? ""),
      String(body.message.text ?? "")
    );
    if (!parsed) {
      return NextResponse.json({ ok: true, skipped: true });
    }
    nextSplit = { ...nextSplit, [parsed.choice]: (nextSplit[parsed.choice] ?? 0) + 1 };
  } else {
    return NextResponse.json({ error: "provide split or message" }, { status: 400 });
  }

  const { error } = await supabase
    .from("streamer_overlays")
    .update({ audience_split: nextSplit, is_live: true, updated_at: new Date().toISOString() })
    .eq("id", overlay.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, audience_split: nextSplit });
}
