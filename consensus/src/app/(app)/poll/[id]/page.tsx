import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getPollById, getCommentsForPoll } from "@/lib/queries";
import { PollArena } from "@/components/PollArena";

export const revalidate = 10;

export default async function PollPage({ params }: { params: { id: string } }) {
  const poll = await getPollById(params.id);
  if (!poll) notFound();

  const comments = await getCommentsForPoll(poll.id);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-muted hover:text-text flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to feed
        </Link>
      </div>

      <PollArena poll={poll} initialComments={comments} />
    </div>
  );
}

export async function generateMetadata({ params }: { params: { id: string } }) {
  const poll = await getPollById(params.id);
  if (!poll) return { title: "Poll not found" };
  return {
    title: `${poll.title} — The Consensus`,
    description: poll.description ?? `Vote: ${poll.entity_a_name} vs ${poll.entity_b_name}`,
  };
}
