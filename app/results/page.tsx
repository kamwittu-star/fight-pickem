"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";

const EVENT_KEY = "fight-pickem-event";
const RESULTS_KEY = "fight-pickem-results";
const ADMIN_PASSWORD = "Eagleskw17";
const AUTH_KEY = "fight-pickem-admin-auth";
const AUTH_TIME_MS = 2 * 60 * 60 * 1000;
const TIEBREAKER_KEY = "fight-pickem-tiebreaker";

type Fight = {
  fighterA: string;
  fighterB: string;
  weightClass: string;
  rounds: string;
};

type Result = {
  winner: string;
  method: string;
  round: string;
};

export default function ResultsPage() {
  const [fights, setFights] = useState<Fight[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [tieBreakerRound, setTieBreakerRound] = useState("");
const [tieBreakerTime, setTieBreakerTime] = useState("");
  useEffect(() => {
  const saved = localStorage.getItem(AUTH_KEY);
  

  if (!saved) return;

  const loginTime = Number(saved);

  if (Date.now() - loginTime < AUTH_TIME_MS) {
    setAuthenticated(true);
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
}, []);

  useEffect(() => {
  const savedEvent = localStorage.getItem(EVENT_KEY);
  const savedResults = localStorage.getItem(RESULTS_KEY);
  const savedTiebreaker = localStorage.getItem(TIEBREAKER_KEY);

  if (savedTiebreaker) {
    const data = JSON.parse(savedTiebreaker);
    setTieBreakerRound(data.round || "");
    setTieBreakerTime(data.time || "");
  }

  if (savedEvent) {
    const data = JSON.parse(savedEvent);
    const savedFights = data.fights || [];
    setFights(savedFights);

    if (savedResults) {
      setResults(JSON.parse(savedResults));
    } else {
      setResults(
        savedFights.map(() => ({
          winner: "",
          method: "",
          round: "",
        }))
      );
    }
  }
}, []);

  function updateResult(index: number, field: keyof Result, value: string) {
    const updated = [...results];
    updated[index][field] = value;
    setResults(updated);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(updated));
  }
  

  return (
   

    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto max-w-md min-h-screen bg-[#07111f] p-4 pb-24">
        <h1 className="mb-5 text-3xl font-black">Fight Results</h1>

        <div className="space-y-4">
          <div className="mb-5 rounded-xl border border-green-900 bg-[#0b1d35] p-4">
  <h2 className="mb-3 text-xl font-black text-green-400">
    Main Event Tiebreaker Result
  </h2>

  <label className="mb-1 block text-sm font-bold">
    Round
  </label>

  <select
    className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3"
    value={tieBreakerRound}
    onChange={(e) => {
      const round = e.target.value;
      setTieBreakerRound(round);

      localStorage.setItem(
        TIEBREAKER_KEY,
        JSON.stringify({
          round,
          time: tieBreakerTime,
        })
      );
    }}
  >
    <option value="">Select Round</option>
    <option value="1">Round 1</option>
    <option value="2">Round 2</option>
    <option value="3">Round 3</option>
    <option value="4">Round 4</option>
    <option value="5">Round 5</option>
  </select>

  <label className="mb-1 block text-sm font-bold">
    Time Remaining
  </label>

  <input
    className="w-full rounded border border-blue-900 bg-[#07111f] p-3"
    placeholder=""
    value={tieBreakerTime}
    onChange={(e) => {
      const time = e.target.value;
      setTieBreakerTime(time);

      localStorage.setItem(
        TIEBREAKER_KEY,
        JSON.stringify({
          round: tieBreakerRound,
          time,
        })
      );
    }}
  />
</div>
          {fights.map((fight, index) => (
            <div
              key={index}
              className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4"
            >
              <p className="mb-3 font-black">
                Fight {index + 1}: {fight.fighterA} vs {fight.fighterB}
              </p>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Winner
              </label>
              <select
                className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3"
                value={results[index]?.winner || ""}
                onChange={(e) => updateResult(index, "winner", e.target.value)}
              >
                <option value="">No result yet</option>
                <option value={fight.fighterA}>{fight.fighterA}</option>
                <option value={fight.fighterB}>{fight.fighterB}</option>
              </select>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Method
              </label>
              <select
                className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3"
                value={results[index]?.method || ""}
                onChange={(e) => updateResult(index, "method", e.target.value)}
              >
                <option value="">No result yet</option>
                <option value="K.O/T.K.O">K.O/T.K.O</option>
                <option value="Submission">Submission</option>
                <option value="Decision">Decision</option>
              </select>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Round
              </label>
              <select
                className="w-full rounded border border-blue-900 bg-[#07111f] p-3"
                value={results[index]?.round || ""}
                onChange={(e) => updateResult(index, "round", e.target.value)}
              >
                <option value="">No result yet</option>
                <option value="1">Round 1</option>
                <option value="2">Round 2</option>
                <option value="3">Round 3</option>
                <option value="4">Round 4</option>
                <option value="5">Round 5</option>
              </select>
            </div>
          ))}
        </div>

        <a
          href="/leaderboard"
          className="mt-5 block rounded-xl bg-blue-600 p-4 text-center font-black"
        >
          View Leaderboard
        </a>
      </div>
    </main>
  );
}