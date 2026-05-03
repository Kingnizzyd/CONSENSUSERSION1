"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Radio, Copy, Check, ExternalLink, Plus, Loader2, Eye, KeyRound, ToggleLeft, ToggleRight, Palette } from "lucide-react";
import { useSession } from "@/components/SessionProvider";
import { createClient } from "@/lib/supabase/client";
import type { StreamerOverlay, PollWithTally } from "@/lib/types";
import { DEMO_POLLS, DEMO_USER } from "@/lib/demo-data";

export default function CreatorDashboard() {
  const { user, demoMode, loading } = useSession();
  const [overlays, setOverlays] = useState<StreamerOverlay[]>([]);
  const [polls, setPolls] = useState<PollWithTally[]>([]);
  const [selectedPoll, setSelectedPoll] = useState<string>("");
  const [twitchChannel, setTwitchChannel] = useState("");
  const [newTheme, setNewTheme] = useState<"dark" | "light">("dark");
  const [newGoLive, setNewGoLive] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [revealToken, setRevealToken] = useState<Record<string, boolean>>({});

  const persistDemoOverlays = (next: StreamerOverlay[]) => {
    if (!demoMode) return;
    if (typeof window !== "undefined") {
      localStorage.setItem("consensus.demo.overlays", JSON.stringify(next));
    }
  };

  useEffect(() => {
    if (demoMode) {
      setPolls(DEMO_POLLS);
      const stored = typeof window !== "undefined" ? localStorage.getItem("consensus.demo.overlays") : null;
      if (stored) {
        const parsed = JSON.parse(stored) as StreamerOverlay[];
        setOverlays(parsed);
        setSelectedOverlayId(parsed[0]?.id ?? null);
      }
      return;
    }
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const { data: o } = await supabase
        .from("streamer_overlays")
        .select("*")
        .eq("streamer_id", user.id)
        .order("created_at", { ascending: false });
      const list = (o as StreamerOverlay[]) ?? [];
      setOverlays(list);
      setSelectedOverlayId(list[0]?.id ?? null);

      const { data: p } = await supabase
        .from("polls")
        .select("*, tally:poll_tallies(*)")
        .eq("status", "active")
        .limit(100);
      setPolls(
        ((p as any[]) ?? []).map((row) => ({
          ...row,
          tally: row.tally?.[0] ?? { poll_id: row.id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
        }))
      );
    })();
  }, [user, demoMode]);

  const createOverlay = async () => {
    setCreating(true);
    try {
      if (demoMode) {
        const overlay: StreamerOverlay = {
          id: `demo-${Date.now()}`,
          streamer_id: DEMO_USER.id,
          poll_id: selectedPoll || null,
          overlay_token: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
          twitch_channel: twitchChannel || null,
          youtube_channel_id: null,
          audience_split: { A: 0, B: 0, TIE: 0 },
          is_live: newGoLive,
          theme: newTheme,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        const next = newGoLive
          ? [overlay, ...overlays.map((x) => ({ ...x, is_live: false }))]
          : [overlay, ...overlays];
        setOverlays(next);
        persistDemoOverlays(next);
        setSelectedOverlayId(overlay.id);
        return;
      }
      if (!user) return;
      const supabase = createClient();
      if (newGoLive) {
        await supabase.from("streamer_overlays").update({ is_live: false }).eq("streamer_id", user.id);
      }
      const { data, error } = await supabase
        .from("streamer_overlays")
        .insert({
          streamer_id: user.id,
          poll_id: selectedPoll || null,
          twitch_channel: twitchChannel || null,
          is_live: newGoLive,
          theme: newTheme,
        })
        .select()
        .single();
      if (!error && data) {
        const created = data as StreamerOverlay;
        setOverlays((prev) => [created, ...prev.map((x) => (newGoLive ? { ...x, is_live: false } : x))]);
        setSelectedOverlayId(created.id);
      }
    } finally {
      setCreating(false);
    }
  };

  const updateOverlayLocal = (id: string, updater: (o: StreamerOverlay) => StreamerOverlay) => {
    setOverlays((prev) => {
      const next = prev.map((o) => (o.id === id ? updater(o) : o));
      persistDemoOverlays(next);
      return next;
    });
  };

  const setLive = async (id: string, live: boolean) => {
    if (demoMode) {
      setOverlays((prev) => {
        const next = prev.map((o) => ({ ...o, is_live: live ? o.id === id : o.id === id ? false : o.is_live }));
        persistDemoOverlays(next);
        return next;
      });
      return;
    }
    if (!user) return;
    const supabase = createClient();
    if (live) {
      await supabase.from("streamer_overlays").update({ is_live: false }).eq("streamer_id", user.id);
    }
    await supabase.from("streamer_overlays").update({ is_live: live }).eq("id", id);
    setOverlays((prev) => prev.map((o) => ({ ...o, is_live: live ? o.id === id : o.id === id ? false : o.is_live })));
  };

  const setTheme = async (id: string, theme: "dark" | "light") => {
    if (demoMode) {
      updateOverlayLocal(id, (o) => ({ ...o, theme }));
      return;
    }
    if (!user) return;
    const supabase = createClient();
    await supabase.from("streamer_overlays").update({ theme }).eq("id", id);
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, theme } : o)));
  };

  const selectedOverlay = useMemo(
    () => overlays.find((o) => o.id === selectedOverlayId) ?? overlays[0] ?? null,
    [overlays, selectedOverlayId]
  );

  const copyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      window.prompt("Copy this URL", url);
    }
  };

  if (loading) {
    return <div className="text-center text-muted py-20">Loading…</div>;
  }

  if (!user && !demoMode) {
    return (
      <div className="max-w-md mx-auto card p-8 text-center space-y-4">
        <Radio className="w-12 h-12 mx-auto text-brand" />
        <h1 className="text-xl font-display font-bold">Creator Suite</h1>
        <p className="text-sm text-muted">
          Sign in to generate secure OBS overlay links and plug live polls into your stream.
        </p>
        <Link href="/auth" className="btn-primary inline-flex">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center gap-3">
        <Radio className="w-7 h-7 text-brand" />
        <div>
          <h1 className="text-2xl font-display font-bold">Creator Suite</h1>
          <p className="text-sm text-muted">
            Generate 1080p-ready OBS overlays and capture your audience&apos;s split alongside the global vote.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <section className="card p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4" /> New overlay
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted">Poll</label>
                <select
                  value={selectedPoll}
                  onChange={(e: any) => setSelectedPoll(e.target.value)}
                  className="input mt-1"
                >
                  <option value="">— Select a poll —</option>
                  {polls.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted">Twitch channel (optional)</label>
                <input
                  value={twitchChannel}
                  onChange={(e: any) => setTwitchChannel(e.target.value)}
                  placeholder="e.g. jayblac"
                  className="input mt-1"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <div className="text-xs uppercase tracking-widest text-muted flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" /> Theme
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setNewTheme("dark")}
                    className={newTheme === "dark" ? "btn-primary text-xs" : "btn-ghost text-xs"}
                  >
                    Dark
                  </button>
                  <button
                    onClick={() => setNewTheme("light")}
                    className={newTheme === "light" ? "btn-primary text-xs" : "btn-ghost text-xs"}
                  >
                    Light
                  </button>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <div className="text-xs uppercase tracking-widest text-muted">Go live</div>
                <button
                  onClick={() => setNewGoLive((v) => !v)}
                  className="mt-2 btn-ghost text-xs w-full justify-between"
                >
                  <span>{newGoLive ? "Live" : "Offline"}</span>
                  {newGoLive ? <ToggleRight className="w-5 h-5 text-brand" /> : <ToggleLeft className="w-5 h-5 text-muted" />}
                </button>
              </div>
            </div>

            <button
              onClick={createOverlay}
              disabled={creating || !selectedPoll}
              className="btn-primary"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Generate overlay link
            </button>
          </section>

          <section>
            <h2 className="text-sm uppercase tracking-widest text-muted mb-3">Your overlays</h2>
            {overlays.length === 0 ? (
              <div className="card p-8 text-sm text-muted text-center">No overlays yet.</div>
            ) : (
              <ul className="space-y-3">
                {overlays.map((o) => {
                  const url = typeof window !== "undefined"
                    ? new URL(`/overlay/${o.streamer_id}`, window.location.origin).toString()
                    : `/overlay/${o.streamer_id}`;
                  const poll = polls.find((p) => p.id === o.poll_id);
                  const isSelected = o.id === (selectedOverlayId ?? overlays[0]?.id);
                  const tokenVisible = !!revealToken[o.id];
                  const token = tokenVisible
                    ? o.overlay_token
                    : `••••••••••••${o.overlay_token.slice(-6)}`;

                  return (
                    <li
                      key={o.id}
                      className={isSelected ? "card p-4 space-y-3 ring-2 ring-brand/30" : "card p-4 space-y-3"}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <button onClick={() => setSelectedOverlayId(o.id)} className="min-w-0 flex-1 text-left">
                          <div className="font-semibold truncate">{poll ? poll.title : "No poll selected"}</div>
                          <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted">
                            <span className={o.is_live ? "pill bg-brand/15 text-brand border border-brand/30" : "pill bg-elevated text-muted border border-border"}>
                              {o.is_live ? "LIVE" : "OFFLINE"}
                            </span>
                            <span className="pill bg-elevated text-muted border border-border">theme: {o.theme}</span>
                            {o.twitch_channel && (
                              <span className="pill bg-elevated text-muted border border-border">twitch.tv/{o.twitch_channel}</span>
                            )}
                          </div>
                          <div className="mt-2 text-xs text-muted">
                            audience split {o.audience_split.A}/{o.audience_split.B}/{o.audience_split.TIE}
                          </div>
                        </button>
                        <div className="flex items-center gap-2">
                          <Link href={`/overlay/${o.streamer_id}`} className="btn-ghost text-xs">
                            <Eye className="w-4 h-4" /> Preview
                          </Link>
                          <button onClick={() => copyLink(o.id, url)} className="btn-primary text-xs" type="button">
                            {copiedId === o.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copiedId === o.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>

                      <div className="text-xs font-mono bg-elevated border border-border rounded-lg px-3 py-2 break-all">
                        {url}
                      </div>

                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="rounded-lg border border-border bg-elevated/40 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs uppercase tracking-widest text-muted">Go live</div>
                            <button
                              onClick={() => setLive(o.id, !o.is_live)}
                              className="btn-ghost text-xs"
                            >
                              {o.is_live ? <ToggleRight className="w-5 h-5 text-brand" /> : <ToggleLeft className="w-5 h-5 text-muted" />}
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-muted">Only one overlay can be live at a time.</p>
                        </div>

                        <div className="rounded-lg border border-border bg-elevated/40 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs uppercase tracking-widest text-muted flex items-center gap-1.5">
                              <Palette className="w-3.5 h-3.5" /> Theme
                            </div>
                            <select
                              value={(o.theme as any) ?? "dark"}
                              onChange={(e) => setTheme(o.id, e.target.value as any)}
                              className="bg-elevated border border-border rounded-lg px-2 py-1 text-xs"
                            >
                              <option value="dark">dark</option>
                              <option value="light">light</option>
                            </select>
                          </div>
                          <p className="mt-1 text-xs text-muted">Matches your stream style.</p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border bg-elevated/40 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs uppercase tracking-widest text-muted flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5" /> Webhook token
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setRevealToken((m) => ({ ...m, [o.id]: !m[o.id] }))}
                              className="btn-ghost text-xs"
                            >
                              {tokenVisible ? "Hide" : "Reveal"}
                            </button>
                            <button onClick={() => navigator.clipboard.writeText(o.overlay_token)} className="btn-ghost text-xs">
                              <Copy className="w-4 h-4" /> Copy
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 text-xs font-mono text-muted break-all">{token}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-2">
              <ExternalLink className="w-4 h-4" /> Webhook instructions
            </h2>
            <div className="text-sm text-muted space-y-2">
              <p>
                Send POST requests to <code className="text-text">/functions/v1/overlay-tally</code> with the overlay token.
              </p>
              <div className="text-xs font-mono bg-elevated border border-border rounded-lg px-3 py-2 break-all">
                {JSON.stringify({ overlay_token: "<secret>", split: { A: 120, B: 80, TIE: 5 } })}
              </div>
            </div>
          </section>
        </div>

        <aside className="card p-5 h-fit lg:sticky lg:top-20">
          <div className="text-xs uppercase tracking-widest text-muted">Preview</div>
          {selectedOverlay ? (
            <div className="mt-3 space-y-3">
              <div className="text-sm font-semibold truncate">
                {polls.find((p) => p.id === selectedOverlay.poll_id)?.title ?? "Overlay"}
              </div>
              <div className="aspect-video rounded-xl overflow-hidden border border-border bg-elevated">
                <iframe
                  src={`/overlay/${selectedOverlay.streamer_id}`}
                  className="w-full h-full"
                  title="Overlay preview"
                />
              </div>
              <p className="text-xs text-muted">
                Add to OBS as a Browser Source at 1920×1080. Keep transparency enabled.
              </p>
            </div>
          ) : (
            <div className="mt-3 text-sm text-muted">Create an overlay to preview it here.</div>
          )}
        </aside>
      </div>
    </div>
  );
}
