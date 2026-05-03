"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Check, Lock, Minus, Share2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "./SessionProvider";
import { VoteBar } from "./VoteBar";
import { EntityAvatar } from "./EntityAvatar";
import { MilestoneBadge } from "./MilestoneBadge";
import { cn, formatNumber } from "@/lib/utils";
import type { PollWithTally, VoteChoice } from "@/lib/types";
import { ReceiptModal } from "./ReceiptModal";

interface Props {
  poll: PollWithTally;
}

export function VotePanel({ poll }: Props) {
  const { user, demoMode } = useSession();

  // Live tally state, seeded from SSR
  const [tally, setTally] = useState(poll.tally);
  const [myChoice, setMyChoice] = useState<VoteChoice | null>(null);
  const [roundChoices, setRoundChoices] = useState<Record<number, VoteChoice>>({});
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [predictionChoice, setPredictionChoice] = useState<VoteChoice | null>(null);
  const [predictionLocked, setPredictionLocked] = useState(false);

  const isUpcoming = poll.status === "upcoming";
  const lockedIn = useMemo(() => (isUpcoming ? predictionLocked : !!myChoice), [isUpcoming, predictionLocked, myChoice]);

  // Load my existing vote + subscribe to real-time vote changes
  useEffect(() => {
    if (demoMode) {
      const storedVote = typeof window !== "undefined" ? localStorage.getItem(`consensus.demo.vote.${poll.id}`) : null;
      if (storedVote === "A" || storedVote === "B" || storedVote === "TIE") {
        setMyChoice(storedVote);
      }
      const storedPrediction = typeof window !== "undefined" ? localStorage.getItem(`consensus.demo.prediction.${poll.id}`) : null;
      if (storedPrediction) {
        try {
          const parsed = JSON.parse(storedPrediction);
          const c = parsed?.choice;
          if (c === "A" || c === "B" || c === "TIE") setPredictionChoice(c);
          setPredictionLocked(!!parsed?.locked);
        } catch {
          return;
        }
      }
      return;
    }
    const supabase = createClient();

    const loadMyVote = async () => {
      if (!user) return;
      const { data } = await supabase
        .from("votes")
        .select("choice, round_details")
        .eq("user_id", user.id)
        .eq("poll_id", poll.id)
        .maybeSingle();
      if (data) {
        setMyChoice(data.choice as VoteChoice);
        setRoundChoices((data.round_details as Record<number, VoteChoice>) ?? {});
      }
    };
    loadMyVote();

    // Subscribe to every vote insert/update on this poll and re-tally client-side
    const channel = supabase
      .channel(`poll-votes-${poll.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votes", filter: `poll_id=eq.${poll.id}` },
        async () => {
          const { data } = await supabase.from("poll_tallies").select("*").eq("poll_id", poll.id).single();
          if (data) setTally(data as typeof tally);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, poll.id, demoMode]);

  const submitVote = (choice: VoteChoice) => {
    setError(null);

    if (isUpcoming) {
      if (lockedIn) return;
      setPredictionChoice(choice);
      return;
    }

    if (lockedIn) return;

    if (demoMode) {
      // Optimistic demo tally bump
      setMyChoice(choice);
      setTally((t) => ({
        ...t,
        total_votes: t.total_votes + 1,
        votes_a: t.votes_a + (choice === "A" ? 1 : 0),
        votes_b: t.votes_b + (choice === "B" ? 1 : 0),
        votes_tie: t.votes_tie + (choice === "TIE" ? 1 : 0),
      }));
      if (typeof window !== "undefined") {
        localStorage.setItem(`consensus.demo.vote.${poll.id}`, choice);
      }
      return;
    }

    if (!user) {
      setError("Sign in to cast your vote.");
      return;
    }

    setMyChoice(choice);

    startTransition(async () => {
      const supabase = createClient();
      const payload = {
        user_id: user.id,
        poll_id: poll.id,
        choice,
        round_details: Object.keys(roundChoices).length ? roundChoices : null,
      };
      const { error } = await supabase
        .from("votes")
        .upsert(payload, { onConflict: "user_id,poll_id" });
      if (error) setError(error.message);
    });
  };

  const lockPrediction = () => {
    if (!isUpcoming) return;
    if (!predictionChoice) {
      setError("Pick a side before locking your prediction.");
      return;
    }
    setPredictionLocked(true);
    if (typeof window !== "undefined") {
      localStorage.setItem(
        `consensus.demo.prediction.${poll.id}`,
        JSON.stringify({ choice: predictionChoice, locked: true })
      );
    }
  };

  const setRound = (round: number, choice: VoteChoice) => {
    const next = { ...roundChoices, [round]: choice };
    setRoundChoices(next);
    // Auto-derive overall winner from round majority
    const counts = { A: 0, B: 0, TIE: 0 };
    Object.values(next).forEach((c) => (counts[c] += 1));
    const overall: VoteChoice =
      counts.A > counts.B ? "A" : counts.B > counts.A ? "B" : "TIE";
    if (Object.keys(next).length === poll.rounds) {
      submitVote(overall);
    }
  };

  const disabled = isPending || lockedIn;

  return (
    <div className="card p-6 md:p-8">
      <div className="flex items-center justify-between mb-2">
        <span className="pill bg-elevated text-muted border border-border">{poll.category}</span>
        <MilestoneBadge total={tally.total_votes} />
      </div>

      <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight mb-1">{poll.title}</h1>
      {poll.description && <p className="text-muted mb-6">{poll.description}</p>}

      {(isUpcoming || !lockedIn) && (
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 md:gap-6 mb-6">
          <EntitySide
            name={poll.entity_a_name}
            image={poll.entity_a_image}
            side="A"
            selected={(isUpcoming ? predictionChoice : myChoice) === "A"}
            onClick={() => submitVote("A")}
            disabled={disabled}
          />
          <div className="flex flex-col items-center gap-2">
            <div className="text-xs font-black text-muted tracking-widest">VS</div>
            <button
              onClick={() => submitVote("TIE")}
              disabled={disabled}
              className={cn(
                "rounded-full w-14 h-14 flex items-center justify-center border transition-all text-xs font-bold",
                (isUpcoming ? predictionChoice : myChoice) === "TIE"
                  ? "bg-gold text-black border-gold"
                  : "bg-elevated text-muted border-border hover:border-gold/60 hover:text-gold"
              )}
              title="Tie"
            >
              {(isUpcoming ? predictionChoice : myChoice) === "TIE" ? (
                <Check className="w-5 h-5" />
              ) : (
                <Minus className="w-5 h-5" />
              )}
            </button>
            <div className="text-[10px] uppercase tracking-widest text-muted">Tie</div>
          </div>
          <EntitySide
            name={poll.entity_b_name}
            image={poll.entity_b_image}
            side="B"
            selected={(isUpcoming ? predictionChoice : myChoice) === "B"}
            onClick={() => submitVote("B")}
            disabled={disabled}
            align="right"
          />
        </div>
      )}

      {!isUpcoming && lockedIn && (
        <div className="space-y-4">
          <VoteBar
            a={tally.votes_a}
            b={tally.votes_b}
            tie={tally.votes_tie}
            total={tally.total_votes}
            size="lg"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-muted text-sm">
              <span className="font-semibold text-text">{formatNumber(tally.total_votes)}</span> total votes
            </span>
            <button onClick={() => setReceiptOpen(true)} className="btn-primary text-sm">
              <Share2 className="w-4 h-4" /> Share Ballot
            </button>
          </div>
        </div>
      )}

      {!isUpcoming && !lockedIn && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-muted">
            <span className="font-semibold text-text">{formatNumber(tally.total_votes)}</span> total votes
          </span>
        </div>
      )}

      {isUpcoming && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="pill bg-elevated text-muted border border-border inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Predictions
            </span>
            {poll.lock_deadline && (
              <span className="text-xs text-muted">Lock deadline: {poll.lock_deadline}</span>
            )}
          </div>

          <button
            onClick={lockPrediction}
            disabled={predictionLocked || !predictionChoice}
            className="btn-primary"
          >
            <Lock className="w-4 h-4" /> {predictionLocked ? "Prediction locked" : "Lock Prediction"}
          </button>

          <div className="text-sm text-muted">
            Global results stay hidden until the poll goes live.
          </div>
        </div>
      )}

      {lockedIn && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="pill bg-brand/15 text-brand border border-brand/30">
            <Check className="w-3 h-3" />
            {isUpcoming
              ? `Prediction: ${
                  predictionChoice === "A"
                    ? poll.entity_a_name
                    : predictionChoice === "B"
                    ? poll.entity_b_name
                    : "Tie"
                }`
              : `Your pick: ${myChoice === "A" ? poll.entity_a_name : myChoice === "B" ? poll.entity_b_name : "Tie"}`}
          </span>
        </div>
      )}

      {poll.rounds > 1 && (
        <div className="mt-6 pt-6 border-t border-border">
          <h3 className="font-semibold mb-3">Round-by-round</h3>
          <div className="grid gap-2">
            {Array.from({ length: poll.rounds }, (_, i) => i + 1).map((r) => (
              <RoundRow
                key={r}
                round={r}
                aName={poll.entity_a_name}
                bName={poll.entity_b_name}
                choice={roundChoices[r]}
                onPick={(c) => setRound(r, c)}
                disabled={disabled}
              />
            ))}
          </div>
          <p className="text-xs text-muted mt-3">
            Pick every round to auto-submit your overall winner based on round majority.
          </p>
        </div>
      )}

      {error && <div className="mt-4 text-sm text-red-400">{error}</div>}
      {!user && !demoMode && (
        <div className="mt-4 text-sm text-muted">
          Not signed in yet? <a className="text-brand hover:underline" href="/auth">Sign in</a> to lock in your vote.
        </div>
      )}
      <ReceiptModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        poll={poll}
        choice={myChoice}
      />
    </div>
  );
}

function EntitySide({
  name,
  image,
  side,
  selected,
  onClick,
  disabled,
  align,
}: {
  name: string;
  image: string | null;
  side: "A" | "B";
  selected: boolean;
  onClick: () => void;
  disabled: boolean;
  align?: "left" | "right";
}) {
  const teamColor = side === "A" ? "teamA" : "teamB";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all",
        "disabled:opacity-50",
        selected
          ? side === "A"
            ? "border-teamA bg-teamA/10"
            : "border-teamB bg-teamB/10"
          : "border-border bg-elevated/40 hover:bg-elevated"
      )}
    >
      <EntityAvatar name={name} src={image} side={side} size="xl" />
      <div className={cn("font-semibold text-center", align === "right" && "md:text-right")}>{name}</div>
      <span className={cn("text-[10px] uppercase tracking-widest", `text-${teamColor}`)}>Entity {side}</span>
      {selected && (
        <span className="absolute top-2 right-2 bg-white text-black rounded-full p-1">
          <Check className="w-3 h-3" />
        </span>
      )}
    </button>
  );
}

function RoundRow({
  round,
  aName,
  bName,
  choice,
  onPick,
  disabled,
}: {
  round: number;
  aName: string;
  bName: string;
  choice?: VoteChoice;
  onPick: (c: VoteChoice) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto_1fr] items-center gap-2 p-2 rounded-xl bg-elevated/60">
      <div className="text-xs font-semibold text-muted px-2">R{round}</div>
      <RoundBtn active={choice === "A"} onClick={() => onPick("A")} disabled={disabled} color="teamA">
        {aName}
      </RoundBtn>
      <RoundBtn active={choice === "TIE"} onClick={() => onPick("TIE")} disabled={disabled} color="gold">
        Tie
      </RoundBtn>
      <RoundBtn active={choice === "B"} onClick={() => onPick("B")} disabled={disabled} color="teamB">
        {bName}
      </RoundBtn>
    </div>
  );
}

function RoundBtn({
  active,
  onClick,
  disabled,
  color,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled: boolean;
  color: "teamA" | "teamB" | "gold";
  children: React.ReactNode;
}) {
  const map = {
    teamA: "border-teamA bg-teamA/10 text-teamA",
    teamB: "border-teamB bg-teamB/10 text-teamB",
    gold: "border-gold bg-gold/10 text-gold",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors truncate",
        active ? map[color] : "border-border text-muted hover:text-text hover:bg-elevated"
      )}
    >
      {children}
    </button>
  );
}
