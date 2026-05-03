import type { Comment } from "@/lib/types";

export function countAll(list: Comment[]): number {
  let n = 0;
  for (const c of list) {
    n += 1 + countAll(c.replies ?? []);
  }
  return n;
}

export function toTree(flat: Comment[]): Comment[] {
  const map = new Map<string, Comment>();
  const roots: Comment[] = [];
  for (const r of flat) map.set(r.id, { ...r, replies: [] });
  for (const c of map.values()) {
    if (c.parent_comment_id && map.has(c.parent_comment_id)) {
      map.get(c.parent_comment_id)!.replies!.push(c);
    } else {
      roots.push(c);
    }
  }
  roots.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
  return roots;
}

export function insertComment(list: Comment[], c: Comment): Comment[] {
  if (!c.parent_comment_id) return [c, ...list];
  return list.map((item) =>
    item.id === c.parent_comment_id
      ? { ...item, replies: [...(item.replies ?? []), c] }
      : { ...item, replies: insertComment(item.replies ?? [], c) }
  );
}

export function updateComment(list: Comment[], id: string, fn: (c: Comment) => Comment): Comment[] {
  return list.map((item) =>
    item.id === id ? fn(item) : { ...item, replies: updateComment(item.replies ?? [], id, fn) }
  );
}

