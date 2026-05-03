"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Trash2, CheckCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DEMO_PENDING_POLLS } from "@/lib/demo-data";
import type { PollWithTally } from "@/lib/types";
import { PollCard } from "@/components/PollCard";

export function AdminPendingPolls({ demoMode }: { demoMode?: boolean }) {
  const [items, setItems] = useState<PollWithTally[]>([]);
  const [selected, setSelected] = useState<PollWithTally | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (demoMode) {
      const stored = typeof window !== "undefined" ? localStorage.getItem("consensus.demo.pending_polls") : null;
      if (stored) {
        try {
          setItems(JSON.parse(stored));
          return;
        } catch {
          setItems(DEMO_PENDING_POLLS);
          return;
        }
      }
      setItems(DEMO_PENDING_POLLS);
      return;
    }

    const supabase = createClient();
    (async () => {
      const { data, error } = await supabase
        .from("polls")
        .select("*, tally:poll_tallies(*)")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) {
        setError(error.message);
        setItems([]);
        return;
      }
      const mapped = ((data as any[]) ?? []).map((row) => ({
        ...row,
        tally: row.tally?.[0] ?? { poll_id: row.id, total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
      })) as PollWithTally[];
      setItems(mapped);
    })();
  }, [demoMode]);

  const persistDemo = (next: PollWithTally[]) => {
    if (!demoMode) return;
    if (typeof window !== "undefined") {
      localStorage.setItem("consensus.demo.pending_polls", JSON.stringify(next));
    }
  };

  const approve = (poll: PollWithTally) => {
    setError(null);
    if (demoMode) {
      const next = items.filter((p) => p.id !== poll.id);
      setItems(next);
      persistDemo(next);
      setSelected(null);
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.from("polls").update({ status: "active" }).eq("id", poll.id);
      if (error) {
        setError(error.message);
        return;
      }
      const next = items.filter((p) => p.id !== poll.id);
      setItems(next);
      setSelected(null);
    });
  };

  const remove = (poll: PollWithTally) => {
    setError(null);
    if (demoMode) {
      const next = items.filter((p) => p.id !== poll.id);
      setItems(next);
      persistDemo(next);
      setSelected(null);
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.from("polls").update({ status: "rejected" }).eq("id", poll.id);
      if (error) {
        setError(error.message);
        return;
      }
      const next = items.filter((p) => p.id !== poll.id);
      setItems(next);
      setSelected(null);
    });
  };

  const selectedId = selected?.id ?? null;
  const list = useMemo(() => items, [items]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        {error && <div className="card p-4 text-sm text-red-400">{error}</div>}

        {list.length === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">No pending polls.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={
                  selectedId === p.id
                    ? "rounded-3xl ring-2 ring-brand/40"
                    : "rounded-3xl"
                }
              >
                <div className="text-left">
                  <PollCard poll={p} href={null} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5 h-fit lg:sticky lg:top-20">
        <div className="font-semibold">Review</div>
        {selected ? (
          <div className="mt-4 space-y-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted">Title</div>
              <div className="font-semibold">{selected.title}</div>
              <div className="text-sm text-muted mt-1">{selected.description ?? ""}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <div className="text-xs uppercase tracking-widest text-muted">Entity A</div>
                <div className="font-semibold mt-1">{selected.entity_a_name}</div>
              </div>
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <div className="text-xs uppercase tracking-widest text-muted">Entity B</div>
                <div className="font-semibold mt-1">{selected.entity_b_name}</div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => approve(selected)}
                disabled={isPending}
                className="btn-primary flex-1"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Approve
              </button>
              <button
                onClick={() => remove(selected)}
                disabled={isPending}
                className="btn-ghost flex-1"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 text-sm text-muted">Select a poll to review.</div>
        )}
      </div>
    </div>
  );
}

