"use client";

import { useMemo, useState } from "react";
import { Flag, X } from "lucide-react";

const reasons = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "hate", label: "Hate / discriminatory" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

export function ReportModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState<(typeof reasons)[number]["value"]>("harassment");
  const label = useMemo(() => reasons.find((r) => r.value === reason)?.label ?? "Harassment", [reason]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="absolute inset-x-4 top-16 md:inset-x-0 md:top-24 md:max-w-lg md:mx-auto card p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted">Report</div>
            <h2 className="text-lg font-display font-bold flex items-center gap-2">
              <Flag className="w-5 h-5" /> Report comment
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost text-xs">
            <X className="w-4 h-4" /> Close
          </button>
        </div>

        <div className="mt-4">
          <label className="text-xs uppercase tracking-widest text-muted">Reason</label>
          <select value={reason} onChange={(e) => setReason(e.target.value as any)} className="input mt-1">
            {reasons.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted">Admins review reports and can remove content.</p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button
            onClick={() => {
              onSubmit(reason);
              onClose();
            }}
            className="btn-primary"
          >
            Submit report ({label})
          </button>
        </div>
      </div>
    </div>
  );
}

