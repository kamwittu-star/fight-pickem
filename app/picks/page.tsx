"use client";

import { useEffect, useMemo, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { getActiveEventId } from "../lib/activeEvents";

type Fight = {
  fighterA: string;
  fighterB: string;
  weightClass: string;
  rounds: string;
};

type Pick = {
  winner: string;
  method: string;
  round: string;
};

export default function PicksPage() {
  const [loading, setLoading] = useState(true);

  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [playerName, setPlayerName] = useState("");

  const [eventName, setEventName] = useState("MMA Pick’em");
  const [fights, setFights] = useState<Fight[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [picksOpen, setPicksOpen] = useState(true);
  const [tieBreakerRound, setTieBreakerRound] = useState("");
  const [tieBreakerTime, setTieBreakerTime] = useState("");

  useEffect(() => {
    async function loadPage() {
      setLoading(true);

      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      if (!user) {
        setUserId("");
        setUserEmail("");
        setPlayerName("");
        await loadEvent();
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email || "");

      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      const fallbackName = (user.email || "Player").split("@")[0];
      setPlayerName(profileData?.display_name || fallbackName);

      await loadEvent();
      setLoading(false);
    }

    loadPage();
  }, []);

  async function loadEvent() {
    const activeEventId = getActiveEventId();

    const { data, error } = await supabase
      .from("events")
      .select("event_data")
      .eq("id", activeEventId)
      .maybeSingle();

    if (error) {
      console.warn("Supabase event load warning:", error);
      return;
    }

    if (!data?.event_data) return;

    const event = data.event_data;
    const savedFights = event.fights || [];

    setEventName(event.eventName || "MMA Pick’em");
    setFights(savedFights);
    setPicksOpen(event.picksOpen ?? true);

    setPicks(
      savedFights.map(() => ({
        winner: "",
        method: "",
        round: "",
      }))
    );
  }

  const completedPicks = useMemo(() => {
    return picks.filter((pick) => pick.winner && pick.method && pick.round)
      .length;
  }, [picks]);

  function updatePick(index: number, field: keyof Pick, value: string) {
    const updated = [...picks];

    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    setPicks(updated);
  }

  async function submitPicks() {
    const activeEventId = getActiveEventId();

    if (!userId) {
      alert("You need to log in before submitting picks.");
      return;
    }

    if (!playerName.trim()) {
      alert("Your profile needs a display name.");
      return;
    }

    if (!picksOpen) {
      alert("Picks are locked.");
      return;
    }

    if (fights.length === 0) {
      alert("No fights have been added yet.");
      return;
    }

    const hasMissingPick = picks.some(
      (pick) => !pick.winner || !pick.method || !pick.round
    );

    if (hasMissingPick) {
      alert("Finish your winner, method, and round for every fight.");
      return;
    }

    if (!tieBreakerRound || !tieBreakerTime.trim()) {
      alert("Fill out the main event tiebreaker.");
      return;
    }

    const cleanName = playerName.trim();

    const newEntry = {
      eventId: activeEventId,
      userId,
      playerName: cleanName,
      userEmail,
      picks,
      tieBreakerRound,
      tieBreakerTime,
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase.from("picks").upsert(
      {
        event_id: activeEventId,
        user_id: userId,
        player_name: cleanName,
        pick_data: newEntry,
        created_at: new Date().toISOString(),
      },
      {
        onConflict: "event_id,user_id",
      }
    );

    if (error) {
      console.error("Supabase picks save error:", error);
      alert("There was a problem submitting your picks.");
      return;
    }

    alert("Picks submitted!");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">Loading picks...</p>
          </div>

          <BottomNav active="picks" />
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center shadow-2xl shadow-black/40">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Submit Picks
            </p>

            <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
              Log In Required
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              You need to log in or create an account before submitting picks.
            </p>

            <a
              href="/login"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
            >
              Log In / Create Account
            </a>

            <a
              href="/fight-card"
              className="mt-3 block rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
            >
              View Fight Card
            </a>
          </section>

          <BottomNav active="picks" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                Submit Picks
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
                {eventName}
              </h1>

              <p className="mt-2 text-sm font-bold text-zinc-500">
                Pick each winner, method, and round.
              </p>
            </div>

            <StatusBadge open={picksOpen} />
          </div>

          <div className="mt-5 rounded-2xl bg-black/60 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-black text-zinc-400">Progress</p>
              <p className="text-sm font-black text-[#d6a84f]">
                {completedPicks}/{fights.length}
              </p>
            </div>

            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#151515]">
              <div
                className="h-full rounded-full bg-[#d6a84f]"
                style={{
                  width:
                    fights.length === 0
                      ? "0%"
                      : `${(completedPicks / fights.length) * 100}%`,
                }}
              />
            </div>
          </div>
        </header>

        {!picksOpen && (
          <div className="mt-5 rounded-3xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold leading-6 text-red-300">
            Picks are locked. You can view the card, but you cannot submit or
            change picks.
          </div>
        )}

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Picking As
          </p>

          <p className="mt-2 text-2xl font-black">{playerName}</p>

          <p className="mt-1 break-words text-sm font-bold text-zinc-500">
            {userEmail}
          </p>

          <a
            href="/profile"
            className="mt-4 block rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Edit Profile Name
          </a>
        </section>

        <section className="mt-5 space-y-4">
          {fights.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
              <p className="text-lg font-black">No fights added yet</p>
              <p className="mt-2 text-sm font-bold text-zinc-500">
                The admin needs to add fights before players can submit picks.
              </p>
            </div>
          )}

          {fights.map((fight, index) => {
            const maxRounds = Number(fight.rounds || "3");
            const roundOptions = Array.from(
              { length: maxRounds },
              (_, roundIndex) => String(roundIndex + 1)
            );

            return (
              <div
                key={index}
                className="rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                      Fight {index + 1}
                    </p>

                    <h2 className="mt-2 text-2xl font-black leading-tight">
                      {fight.fighterA || "Fighter 1"} vs{" "}
                      {fight.fighterB || "Fighter 2"}
                    </h2>

                    <p className="mt-2 text-sm font-bold text-zinc-500">
                      {fight.weightClass || "Weight class"} • {fight.rounds}{" "}
                      rounds
                    </p>
                  </div>

                  {picks[index]?.winner &&
                    picks[index]?.method &&
                    picks[index]?.round && (
                      <span className="rounded-full bg-green-400 px-3 py-1 text-xs font-black text-black">
                        DONE
                      </span>
                    )}
                </div>

                <div>
                  <p className="mb-2 text-sm font-black text-zinc-400">
                    Winner
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <PickButton
                      label={fight.fighterA || "Fighter 1"}
                      active={picks[index]?.winner === fight.fighterA}
                      disabled={!picksOpen}
                      onClick={() =>
                        updatePick(index, "winner", fight.fighterA)
                      }
                    />

                    <PickButton
                      label={fight.fighterB || "Fighter 2"}
                      active={picks[index]?.winner === fight.fighterB}
                      disabled={!picksOpen}
                      onClick={() =>
                        updatePick(index, "winner", fight.fighterB)
                      }
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 text-sm font-black text-zinc-400">
                    Method
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <PickButton
                      label="KO/TKO"
                      active={picks[index]?.method === "K.O/T.K.O"}
                      disabled={!picksOpen}
                      onClick={() =>
                        updatePick(index, "method", "K.O/T.K.O")
                      }
                    />

                    <PickButton
                      label="Sub"
                      active={picks[index]?.method === "Submission"}
                      disabled={!picksOpen}
                      onClick={() =>
                        updatePick(index, "method", "Submission")
                      }
                    />

                    <PickButton
                      label="Decision"
                      active={picks[index]?.method === "Decision"}
                      disabled={!picksOpen}
                      onClick={() =>
                        updatePick(index, "method", "Decision")
                      }
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 text-sm font-black text-zinc-400">
                    Round
                  </p>

                  <div className="grid grid-cols-5 gap-2">
                    {roundOptions.map((round) => (
                      <PickButton
                        key={round}
                        label={round}
                        active={picks[index]?.round === round}
                        disabled={!picksOpen}
                        onClick={() => updatePick(index, "round", round)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Main Event Tiebreaker
          </p>

          <h2 className="mt-2 text-2xl font-black">Tiebreaker</h2>

          <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
            Guess what round the main event ends and the time remaining.
          </p>

          <div className="mt-5">
            <p className="mb-2 text-sm font-black text-zinc-400">Round</p>

            <div className="grid grid-cols-5 gap-2">
              {["1", "2", "3", "4", "5"].map((round) => (
                <PickButton
                  key={round}
                  label={round}
                  active={tieBreakerRound === round}
                  disabled={!picksOpen}
                  onClick={() => setTieBreakerRound(round)}
                />
              ))}
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-black text-zinc-400">
              Time Remaining
            </label>

            <input
              className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f] disabled:opacity-50"
              placeholder="Example: 2:14"
              value={tieBreakerTime}
              disabled={!picksOpen}
              onChange={(e) => setTieBreakerTime(e.target.value)}
            />
          </div>
        </section>

        <button
          disabled={!picksOpen}
          onClick={submitPicks}
          className={`mt-5 w-full rounded-2xl p-5 text-lg font-black active:scale-[0.98] disabled:opacity-50 ${
            picksOpen ? "bg-[#d6a84f] text-black" : "bg-zinc-700 text-zinc-400"
          }`}
        >
          {picksOpen ? "Submit Picks" : "Picks Locked"}
        </button>

        <a
          href="/mma"
          className="mt-3 block rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
        >
          Back to Events
        </a>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function PickButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || !label}
      onClick={onClick}
      className={`min-h-12 rounded-2xl border px-3 py-3 text-sm font-black active:scale-[0.97] disabled:opacity-50 ${
        active
          ? "border-[#d6a84f] bg-[#d6a84f] text-black"
          : "border-white/10 bg-black/60 text-zinc-300"
      }`}
    >
      {label}
    </button>
  );
}

function StatusBadge({ open }: { open: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${
        open ? "bg-green-400 text-black" : "bg-red-600 text-white"
      }`}
    >
      {open ? "OPEN" : "LOCKED"}
    </span>
  );
}