"use client";

import { useMemo, useState } from "react";
import { Plus, CheckCircle2, X } from "lucide-react";
import { isDemoMode } from "@/lib/demo-data";
import type { PollWithTally } from "@/lib/types";

type Draft = {
  title: string;
  description: string;
  category: string;
  entityA: string;
  entityB: string;
};

export function CreatePollEntry({ categories }: { categories: string[] }) {
  const demoMode = isDemoMode();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    title: "",
    description: "",
    category: categories[0] ?? "General",
    entityA: "",
    entityB: "",
  });

  const canSubmit =
    draft.title.trim().length >= 4 &&
    draft.entityA.trim().length >= 1 &&
    draft.entityB.trim().length >= 1 &&
    draft.category.trim().length >= 1;

  const categoryOptions = useMemo(() => {
    const base = categories.filter((c) => c !== "All");
    return base.length > 0 ? base : ["General"];
  }, [categories]);

  const submit = () => {
    if (!canSubmit) return;

    if (demoMode) {
      const now = new Date().toISOString();
      const poll: PollWithTally = {
        id: `pending_${Date.now()}`,
        title: draft.title.trim(),
        description: draft.description.trim() ? draft.description.trim() : null,
        entity_a_name: draft.entityA.trim(),
        entity_a_image: null,
        entity_b_name: draft.entityB.trim(),
        entity_b_image: null,
        category: draft.category,
        rounds: 3,
        status: "pending",
        featured: false,
        created_by: "demo",
        created_at: now,
        lock_deadline: null,
        overall_split: null,
        regional_data: null,
        streamer_data: null,
        tally: { poll_id: "", total_votes: 0, votes_a: 0, votes_b: 0, votes_tie: 0 },
      };
      poll.tally.poll_id = poll.id;

      const key = "consensus.demo.pending_polls";
      const stored = typeof window !== "undefined" ? localStorage.getItem(key) : null;
      const prev: PollWithTally[] = stored ? (JSON.parse(stored) as PollWithTally[]) : [];
      const next = [poll, ...prev];
      localStorage.setItem(key, JSON.stringify(next));
    }

    setOpen(false);
    setToast("Poll submitted — pending admin approval");
    setDraft({ title: "", description: "", category: categoryOptions[0] ?? "General", entityA: "", entityB: "" });
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className="card p-4 md:p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="font-semibold">Create a poll</div>
          <div className="text-xs text-muted">Submit a draft. Admins approve before it hits the feed.</div>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> Create poll
        </button>
      </div>

      {toast && (
        <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-200 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4" />
            <span className="truncate">{toast}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 rounded hover:bg-emerald-500/10 transition-colors" aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-4 top-12 md:inset-x-0 md:top-24 md:max-w-xl md:mx-auto card p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-widest text-muted">New poll</div>
                <h2 className="text-lg font-display font-bold">Submit for approval</h2>
              </div>
              <button onClick={() => setOpen(false)} className="btn-ghost text-xs">
                <X className="w-4 h-4" /> Close
              </button>
            </div>

            {!demoMode && (
              <div className="mt-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs p-3">
                Poll submission is wired for demo only right now. Configure Supabase to persist drafts.
              </div>
            )}

            <div className="mt-4 grid gap-3">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted">Title</label>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g. Swamp vs Snake Eyez — who won?"
                  className="input mt-1"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted">Entity A</label>
                  <input
                    value={draft.entityA}
                    onChange={(e) => setDraft((d) => ({ ...d, entityA: e.target.value }))}
                    placeholder="Entity A"
                    className="input mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted">Entity B</label>
                  <input
                    value={draft.entityB}
                    onChange={(e) => setDraft((d) => ({ ...d, entityB: e.target.value }))}
                    placeholder="Entity B"
                    className="input mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted">Category</label>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                  className="input mt-1"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted">Description (optional)</label>
                <textarea
                  value={draft.description}
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                  placeholder="Add context, stakes, or a hot take…"
                  rows={3}
                  className="input mt-1 resize-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="btn-ghost">
                Cancel
              </button>
              <button onClick={submit} disabled={!canSubmit} className="btn-primary">
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

