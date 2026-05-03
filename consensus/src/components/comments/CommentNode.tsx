"use client";

import { ArrowBigDown, ArrowBigUp, Flag, MessageSquare } from "lucide-react";
import { cn, formatNumber, initials, timeAgo } from "@/lib/utils";
import type { Comment } from "@/lib/types";

export function CommentNode({
  comment,
  depth,
  onReact,
  onReplyClick,
  replyTarget,
  replyDraft,
  onReplyChange,
  onReplySubmit,
  canInteract,
  onReport,
}: {
  comment: Comment;
  depth: number;
  onReact: (id: string, v: 1 | -1) => void;
  onReplyClick: (id: string) => void;
  replyTarget: string | null;
  replyDraft: (id: string) => string;
  onReplyChange: (id: string, v: string) => void;
  onReplySubmit: (parentId: string | null) => void;
  canInteract: boolean;
  onReport: (commentId: string) => void;
}) {
  const score = comment.upvotes - comment.downvotes;
  return (
    <div className={cn("flex gap-3", depth > 0 && "ml-4 pl-4 border-l border-border")}> 
      <div className="flex flex-col items-center gap-1 pt-1">
        <button
          onClick={() => onReact(comment.id, 1)}
          disabled={!canInteract}
          className={cn(
            "p-1 rounded hover:bg-elevated transition-colors",
            comment.my_reaction === 1 ? "text-brand" : "text-muted"
          )}
        >
          <ArrowBigUp className="w-5 h-5" />
        </button>
        <span className={cn("text-xs font-semibold", score > 0 ? "text-brand" : "text-muted")}>
          {formatNumber(score)}
        </span>
        <button
          onClick={() => onReact(comment.id, -1)}
          disabled={!canInteract}
          className={cn(
            "p-1 rounded hover:bg-elevated transition-colors",
            comment.my_reaction === -1 ? "text-teamB" : "text-muted"
          )}
        >
          <ArrowBigDown className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 text-sm">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 flex items-center justify-center text-xs font-bold">
            {initials(comment.author?.username ?? "?")}
          </div>
          <span className="font-semibold">{comment.author?.username ?? "anon"}</span>
          {comment.author && comment.author.reputation_score >= 1000 && (
            <span className="pill bg-gold/15 text-gold border border-gold/30">
              ⭐ {formatNumber(comment.author.reputation_score)}
            </span>
          )}
          <span className="text-xs text-muted">· {timeAgo(comment.created_at)}</span>
          {comment.is_flagged && (
            <span className="pill bg-amber-500/10 text-amber-300 border border-amber-500/30">flagged</span>
          )}
        </div>

        <p className="text-sm whitespace-pre-wrap break-words">{comment.content}</p>

        <div className="mt-2 flex items-center gap-3 text-xs text-muted">
          <button
            onClick={() => onReplyClick(comment.id)}
            disabled={!canInteract}
            className="hover:text-text transition-colors flex items-center gap-1"
          >
            <MessageSquare className="w-3.5 h-3.5" /> Reply
          </button>
          <button
            onClick={() => onReport(comment.id)}
            disabled={!canInteract}
            className="hover:text-text transition-colors flex items-center gap-1"
            title="Report"
          >
            <Flag className="w-3.5 h-3.5" /> Report
          </button>
        </div>

        {replyTarget === comment.id && (
          <div className="mt-2">
            <textarea
              value={replyDraft(comment.id)}
              onChange={(e: any) => onReplyChange(comment.id, e.target.value)}
              rows={2}
              placeholder="Reply..."
              className="input resize-none text-sm"
            />
            <div className="mt-1 flex justify-end gap-2">
              <button onClick={() => onReplyClick(comment.id)} className="btn-ghost text-xs">
                Cancel
              </button>
              <button
                onClick={() => onReplySubmit(comment.id)}
                disabled={!replyDraft(comment.id).trim()}
                className="btn-primary text-xs"
              >
                Reply
              </button>
            </div>
          </div>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 space-y-3">
            {comment.replies.map((r) => (
              <CommentNode
                key={r.id}
                comment={r}
                depth={depth + 1}
                onReact={onReact}
                onReplyClick={onReplyClick}
                replyTarget={replyTarget}
                replyDraft={replyDraft}
                onReplyChange={onReplyChange}
                onReplySubmit={onReplySubmit}
                canInteract={canInteract}
                onReport={onReport}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

