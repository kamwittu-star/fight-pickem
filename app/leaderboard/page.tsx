"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";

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

function scorePick(pick: Pick, result: Result) {
  if (!result || !result.winner) return 0;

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

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<ScoredEntry[]>([]);

  useEffect(() => {
    async function loadLeaderboard() {
      const { data: picksData, error: picksError } = await supabase
        .from("picks")
        .select("pick_data");

      if (picksError) {
        console.error("Supabase picks error:", picksError);
        return;
      }

      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("results_data, tiebreaker_data")
        .eq("id", 1)
        .single();

      if (eventError) {
        console.error("Supabase event error:", eventError);
        return;
      }

      const picks: Entry[] =
        picksData?.map((row: any) => row.pick_data).filter(Boolean) || [];

      const results: Result[] = eventData?.results_data || [];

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

  const podium = entries.slice(0, 3);

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <h1 className="mb-5 text-3xl font-black">Leaderboard</h1>

        <section className="mb-5 rounded-xl border border-blue-900 bg-[#0b1d35] p-4">
          <h2 className="mb-3 text-xl font-black">Top 3</h2>

          {podium.length === 0 && (
            <p className="text-slate-400">No picks submitted yet.</p>
          )}

          <div className="space-y-3">
            {podium.map((entry, index) => {
              const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉";

              return (
                <div
                  key={`${entry.playerName}-${index}`}
                  className="flex items-center justify-between rounded-lg bg-[#07111f] p-3"
                >
                  <span className="font-black">
                    {medal} {entry.playerName}
                  </span>

                  <span className="text-xl font-black text-green-400">
                    {entry.totalPoints}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          {entries.length === 0 && (
            <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-slate-400">
              No leaderboard results yet.
            </div>
          )}

          {entries.map((entry, index) => (
            <div
              key={`${entry.playerName}-${index}`}
              className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4"
            >
              <div className="flex justify-between">
                <div>
                  <p className="text-lg font-black">
                    #{index + 1} {entry.playerName}
                  </p>
                  <p className="text-sm text-slate-400">
                    Tiebreaker:{" "}
                    {entry.tieBreakerDiff === 999999
                      ? "-"
                      : `${entry.tieBreakerDiff} sec off`}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-black text-green-400">
                    {entry.totalPoints}
                  </p>
                  <p className="text-xs text-slate-400">points</p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {entry.fightScores.map((score, fightIndex) => (
                  <div
                    key={fightIndex}
                    className="rounded bg-[#07111f] p-2 text-center text-xs"
                  >
                    <p className="text-slate-400">F{fightIndex + 1}</p>
                    <p className="font-black text-blue-400">{score}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <BottomNav active="leaderboard" />
      </div>
    </main>
  );
}