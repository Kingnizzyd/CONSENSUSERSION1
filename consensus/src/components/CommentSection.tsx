"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { MessageSquare, Send, CheckCircle2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "./SessionProvider";
import { moderateText } from "@/lib/moderation";
import { formatNumber } from "@/lib/utils";
import type { Comment } from "@/lib/types";
import { CommentNode } from "@/components/comments/CommentNode";
import { ReportModal } from "@/components/comments/ReportModal";
import { countAll, insertComment, toTree, updateComment } from "@/components/comments/commentTree";

interface Props {
  pollId: string;
  initialComments: Comment[];
}

export function CommentSection({ pollId, initialComments }: Props) {
  const { user, demoMode } = useSession();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [newComment, setNewComment] = useState("");
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  // Real-time: refresh tree on any comment change for this poll
  useEffect(() => {
    if (demoMode) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`poll-comments-${pollId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `poll_id=eq.${pollId}` },
        () => refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comment_reactions" },
        () => refresh()
      )
      .subscribe();

    async function refresh() {
      const { data } = await supabase
        .from("comments")
        .select("*, author:users!comments_user_id_fkey(id,username,avatar_url,reputation_score)")
        .eq("poll_id", pollId)
        .order("created_at", { ascending: true });
      if (data) setComments(toTree(data as Comment[]));
    }

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pollId, demoMode]);

  const totalCount = useMemo(() => countAll(comments), [comments]);

  const submit = (parentId: string | null) => {
    setError(null);
    const content = (parentId ? replyDraftFor(parentId) : newComment).trim();
    if (!content) return;

    const mod = moderateText(content);
    if (!mod.clean) {
      setError(`Blocked — ${mod.reason}`);
      return;
    }

    if (demoMode) {
      // Local-only comment for demo
      const fake: Comment = {
        id: `local-${Date.now()}`,
        poll_id: pollId,
        user_id: "demo",
        parent_comment_id: parentId,
        content,
        upvotes: 0,
        downvotes: 0,
        is_flagged: false,
        created_at: new Date().toISOString(),
        author: { id: "demo", username: "you", avatar_url: null, reputation_score: 0 },
        replies: [],
      };
      setComments((prev) => insertComment(prev, fake));
      if (parentId) setReplyDrafts({});
      else setNewComment("");
      setReplyTarget(null);
      return;
    }

    if (!user) {
      setError("Sign in to join the debate.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.from("comments").insert({
        poll_id: pollId,
        user_id: user.id,
        parent_comment_id: parentId,
        content,
      });
      if (error) setError(error.message);
      else {
        if (parentId) setReplyDrafts({});
        else setNewComment("");
        setReplyTarget(null);
      }
    });
  };

  // Reply draft state (small per-thread map)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const replyDraftFor = (id: string) => replyDrafts[id] ?? "";

  const react = async (commentId: string, value: 1 | -1) => {
    if (demoMode) {
      setComments((prev) =>
        updateComment(prev, commentId, (c) => ({
          ...c,
          upvotes: c.upvotes + (value === 1 ? 1 : 0) - (c.my_reaction === 1 ? 1 : 0),
          downvotes: c.downvotes + (value === -1 ? 1 : 0) - (c.my_reaction === -1 ? 1 : 0),
          my_reaction: c.my_reaction === value ? c.my_reaction : value,
        }))
      );
      return;
    }
    if (!user) return;
    const supabase = createClient();
    await supabase
      .from("comment_reactions")
      .upsert({ comment_id: commentId, user_id: user.id, value }, { onConflict: "comment_id,user_id" });
  };

  const report = async (commentId: string, reason: string) => {
    setError(null);
    if (demoMode) {
      setComments((prev) => updateComment(prev, commentId, (c) => ({ ...c, is_flagged: true })));
      setToast("Report submitted. Thanks for keeping it clean.");
      window.setTimeout(() => setToast(null), 2200);
      return;
    }
    if (!user) {
      setError("Sign in to report content.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({ comment_id: commentId, user_id: user.id, reason });
    if (error) setError(error.message);
    else {
      setToast("Report submitted.");
      window.setTimeout(() => setToast(null), 2200);
    }
  };

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-display font-bold flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Debate
          <span className="text-muted font-normal text-sm">· {formatNumber(totalCount)}</span>
        </h2>
      </div>

      {toast && (
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-200 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4" />
            <span className="truncate">{toast}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 rounded hover:bg-emerald-500/10 transition-colors" aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="mb-6">
        <textarea
          value={newComment}
          onChange={(e: any) => setNewComment(e.target.value)}
          placeholder={user || demoMode ? "Drop your take..." : "Sign in to drop your take..."}
          rows={3}
          className="input resize-none"
          disabled={!user && !demoMode}
        />
        {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
        <div className="mt-2 flex justify-end">
          <button
            onClick={() => submit(null)}
            disabled={!newComment.trim() || isPending || (!user && !demoMode)}
            className="btn-primary text-sm"
          >
            <Send className="w-4 h-4" />
            Post
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {comments.length === 0 && (
          <p className="text-sm text-muted text-center py-8">
            No takes yet. Be the first to weigh in.
          </p>
        )}
        {comments.map((c) => (
          <CommentNode
            key={c.id}
            comment={c}
            depth={0}
            onReact={react}
            onReplyClick={(id) => setReplyTarget(id === replyTarget ? null : id)}
            replyTarget={replyTarget}
            replyDraft={replyDraftFor}
            onReplyChange={(id, v) => setReplyDrafts({ [id]: v })}
            onReplySubmit={submit}
            canInteract={!!(user || demoMode)}
            onReport={(id) => setReportTarget(id)}
          />
        ))}
      </div>

      <ReportModal
        open={!!reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={(reason) => {
          if (!reportTarget) return;
          report(reportTarget, reason);
        }}
      />
    </div>
  );
}
