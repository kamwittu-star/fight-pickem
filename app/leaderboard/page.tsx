"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { getActiveEventId } from "../lib/activeEvents";

type Pick = {
  winner: string;
  method: string;
  round: string;
};

type Entry = {
  playerName: string;
  picks: Pick[];
  tieBreakerRound?: string;
  tieBreakerTime?: string;
};

type Result = {
  winner: string;
  method: string;
  round: string;
};

type ScoredEntry = Entry & {
  totalPoints: number;
  fightScores: number[];
  tieBreakerDiff: number;
};

function scorePick(pick?: Pick, result?: Result) {
  if (!pick || !result || !result.winner) return 0;

  let points = 0;

  const winnerCorrect = pick.winner === result.winner;
  const methodCorrect = pick.method === result.method;
  const roundCorrect = pick.round === result.round;

  if (winnerCorrect) points += 3;
  if (methodCorrect) points += 2;
  if (roundCorrect) points += 1;

  if (winnerCorrect && methodCorrect && roundCorrect) {
    points += 2;
  }

  return points;
}

function timeToSeconds(time: string) {
  const parts = time.split(":");
  if (parts.length !== 2) return null;

  const minutes = Number(parts[0]);
  const seconds = Number(parts[1]);

  if (Number.isNaN(minutes) || Number.isNaN(seconds)) return null;

  return minutes * 60 + seconds;
}

function finishMoment(round: string, timeRemaining: string) {
  const roundNumber = Number(round);
  const remainingSeconds = timeToSeconds(timeRemaining);

  if (!roundNumber || remainingSeconds === null) return null;

  const roundLength = 5 * 60;
  return (roundNumber - 1) * roundLength + (roundLength - remainingSeconds);
}

function formatMoney(amount: number) {
  if (!Number.isFinite(amount)) return "$0";

  return `$${amount.toFixed(2).replace(".00", "")}`;
}

export default function LeaderboardPage() {
  const [eventName, setEventName] = useState("MMA Pick’em");
  const [entries, setEntries] = useState<ScoredEntry[]>([]);
  const [entryFee, setEntryFee] = useState("0");
  const [firstPlacePercent, setFirstPlacePercent] = useState("70");
  const [secondPlacePercent, setSecondPlacePercent] = useState("20");
  const [thirdPlacePercent, setThirdPlacePercent] = useState("10");
  const [resultsEntered, setResultsEntered] = useState(0);

  useEffect(() => {
    async function loadLeaderboard() {
      const activeEventId = getActiveEventId();

      const { data: picksData, error: picksError } = await supabase
        .from("picks")
        .select("pick_data, created_at")
        .eq("event_id", activeEventId)
        .order("created_at", { ascending: true });

      if (picksError) {
        console.warn("Supabase picks warning:", picksError);
        return;
      }

      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("event_data, results_data, tiebreaker_data")
        .eq("id", activeEventId)
        .maybeSingle();

      if (eventError) {
        console.warn("Supabase event warning:", eventError);
        return;
      }

      const event = eventData?.event_data;

      setEventName(event?.eventName || "MMA Pick’em");
      setEntryFee(event?.entryFee || "0");
      setFirstPlacePercent(event?.firstPlacePercent || "70");
      setSecondPlacePercent(event?.secondPlacePercent || "20");
      setThirdPlacePercent(event?.thirdPlacePercent || "10");

      const picks: Entry[] =
        picksData
          ?.map((row: any) => row.pick_data)
          .filter(Boolean)
          .map((entry: any) => ({
            playerName: entry.playerName || "Unknown Player",
            picks: entry.picks || [],
            tieBreakerRound: entry.tieBreakerRound || "",
            tieBreakerTime: entry.tieBreakerTime || "",
          })) || [];

      const results: Result[] = eventData?.results_data || [];

      setResultsEntered(results.filter((result) => result?.winner).length);

      const actualTie = eventData?.tiebreaker_data || null;

      const actualMoment = actualTie
        ? finishMoment(actualTie.round, actualTie.time)
        : null;

      const scored = picks
        .map((entry) => {
          const fightScores = entry.picks.map((pick, index) =>
            scorePick(pick, results[index])
          );

          const totalPoints = fightScores.reduce(
            (sum, score) => sum + score,
            0
          );

          const playerMoment = finishMoment(
            entry.tieBreakerRound || "",
            entry.tieBreakerTime || ""
          );

          const tieBreakerDiff =
            actualMoment !== null && playerMoment !== null
              ? Math.abs(actualMoment - playerMoment)
              : 999999;

          return {
            ...entry,
            fightScores,
            totalPoints,
            tieBreakerDiff,
          };
        })
        .sort((a, b) => {
          if (b.totalPoints !== a.totalPoints) {
            return b.totalPoints - a.totalPoints;
          }

          return a.tieBreakerDiff - b.tieBreakerDiff;
        });

      setEntries(scored);
    }

    loadLeaderboard();

    window.addEventListener("focus", loadLeaderboard);
    const refresh = setInterval(loadLeaderboard, 5000);

    return () => {
      window.removeEventListener("focus", loadLeaderboard);
      clearInterval(refresh);
    };
  }, []);

  const pot = Number(entryFee || 0) * entries.length;
  const podium = entries.slice(0, 3);

  function payoutForPlace(index: number) {
    if (index === 0) return pot * (Number(firstPlacePercent || 0) / 100);
    if (index === 1) return pot * (Number(secondPlacePercent || 0) / 100);
    if (index === 2) return pot * (Number(thirdPlacePercent || 0) / 100);
    return 0;
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
            Leaderboard
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            Standings
          </h1>

          <p className="mt-2 text-sm font-bold text-zinc-500">{eventName}</p>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <HeaderStat label="Players" value={entries.length.toString()} />
            <HeaderStat label="Pot" value={formatMoney(pot)} gold />
            <HeaderStat label="Results" value={resultsEntered.toString()} />
          </div>
        </header>

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                Prize Positions
              </p>

              <h2 className="mt-1 text-2xl font-black">Top 3</h2>
            </div>

            <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-black text-zinc-500">
              {entries.length} players
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {podium.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/50 p-5 text-center">
                <p className="text-lg font-black">No picks submitted yet</p>
                <p className="mt-2 text-sm font-bold text-zinc-500">
                  The leaderboard will fill in once players submit picks.
                </p>
              </div>
            )}

            {podium.map((entry, index) => (
              <PodiumCard
                key={`${entry.playerName}-${index}`}
                entry={entry}
                index={index}
                payout={payoutForPlace(index)}
              />
            ))}
          </div>
        </section>

        <section className="mt-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Full Standings</h2>

            <p className="text-sm font-bold text-zinc-500">
              {entries.length} total
            </p>
          </div>

          {entries.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center shadow-xl shadow-black/30">
              <p className="text-lg font-black">No leaderboard results yet</p>
              <p className="mt-2 text-sm font-bold text-zinc-500">
                Submit picks and enter results to generate scores.
              </p>
            </div>
          )}

          {entries.map((entry, index) => (
            <LeaderboardCard
              key={`${entry.playerName}-${index}`}
              entry={entry}
              index={index}
              payout={payoutForPlace(index)}
            />
          ))}
        </section>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/fight-card"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            View Card
          </a>

          <a
            href="/entries"
            className="rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            View Picks
          </a>
        </div>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function HeaderStat({
  label,
  value,
  gold = false,
}: {
  label: string;
  value: string;
  gold?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-black/60 p-3 text-center">
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
        {label}
      </p>

      <p
        className={`mt-1 text-lg font-black ${
          gold ? "text-[#d6a84f]" : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function PodiumCard({
  entry,
  index,
  payout,
}: {
  entry: ScoredEntry;
  index: number;
  payout: number;
}) {
  const place = index === 0 ? "1st" : index === 1 ? "2nd" : "3rd";

  return (
    <div
      className={`rounded-2xl border p-4 ${
        index === 0
          ? "border-[#d6a84f]/50 bg-[#d6a84f]/10"
          : "border-white/10 bg-black/50"
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            {place} Place
          </p>

          <p className="mt-1 text-xl font-black">{entry.playerName}</p>

          <p className="mt-1 text-xs font-bold text-zinc-500">
            Payout: {formatMoney(payout)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-3xl font-black text-[#d6a84f]">
            {entry.totalPoints}
          </p>
          <p className="text-xs font-black uppercase tracking-widest text-zinc-600">
            Points
          </p>
        </div>
      </div>
    </div>
  );
}

function LeaderboardCard({
  entry,
  index,
  payout,
}: {
  entry: ScoredEntry;
  index: number;
  payout: number;
}) {
  const inMoney = index < 3;

  return (
    <div className="rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Rank #{index + 1}
          </p>

          <h2 className="mt-2 text-2xl font-black">{entry.playerName}</h2>

          <p className="mt-1 text-xs font-bold text-zinc-500">
            Tiebreaker:{" "}
            {entry.tieBreakerDiff === 999999
              ? "Pending"
              : `${entry.tieBreakerDiff} sec off`}
          </p>

          {inMoney && (
            <p className="mt-1 text-xs font-black text-[#d6a84f]">
              Projected payout: {formatMoney(payout)}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-black/60 px-4 py-3 text-center">
          <p className="text-3xl font-black text-[#d6a84f]">
            {entry.totalPoints}
          </p>
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">
            Points
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {entry.fightScores.map((score, fightIndex) => (
          <div
            key={fightIndex}
            className="rounded-xl bg-black/60 p-2 text-center"
          >
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">
              F{fightIndex + 1}
            </p>

            <p className="mt-1 text-base font-black text-white">{score}</p>
          </div>
        ))}
      </div>
    </div>
  );
}