"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";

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
  const [playerName, setPlayerName] = useState("");
  const [fights, setFights] = useState<Fight[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [picksOpen, setPicksOpen] = useState(true);
  const [tieBreakerRound, setTieBreakerRound] = useState("");
  const [tieBreakerTime, setTieBreakerTime] = useState("");

  useEffect(() => {
    async function loadEvent() {
      const { data, error } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", 1)
        .single();

      if (error) {
        console.error("Supabase event load error:", error);
        return;
      }

      if (!data?.event_data) return;

      const event = data.event_data;
      const savedFights = event.fights || [];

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

    loadEvent();
  }, []);

  function updatePick(index: number, field: keyof Pick, value: string) {
    const updated = [...picks];
    updated[index][field] = value;
    setPicks(updated);
  }

  async function submitPicks() {
    if (!picksOpen) {
      alert("Picks are locked.");
      return;
    }

    if (!playerName.trim()) {
      alert("Enter your name first.");
      return;
    }

    const cleanName = playerName.trim();

    const newEntry = {
      playerName: cleanName,
      picks,
      tieBreakerRound,
      tieBreakerTime,
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase.from("picks").upsert(
      {
        player_name: cleanName.toLowerCase(),
        pick_data: newEntry,
        created_at: new Date().toISOString(),
      },
      {
        onConflict: "player_name",
      }
    );

    if (error) {
      console.error("Supabase picks save error:", error);
      alert("There was a problem submitting your picks.");
      return;
    }

    alert("Picks submitted!");
  }

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black">Submit Picks</h1>

          <span
            className={`rounded px-3 py-1 text-xs font-black ${
              picksOpen ? "bg-green-500 text-black" : "bg-red-600 text-white"
            }`}
          >
            {picksOpen ? "OPEN" : "LOCKED"}
          </span>
        </div>

        {!picksOpen && (
          <div className="mt-4 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm font-bold text-red-200">
            Picks are locked. You can view the card, but you cannot submit or
            change picks.
          </div>
        )}

        <input
          className="mt-4 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-white"
          placeholder="Your name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          disabled={!picksOpen}
        />

        <div className="mt-5 space-y-4">
          {fights.length === 0 && (
            <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-slate-400">
              No fights added yet.
            </div>
          )}

          {fights.map((fight, index) => (
            <div
              key={index}
              className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-4"
            >
              <p className="mb-3 font-black">
                Fight {index + 1}: {fight.fighterA} vs {fight.fighterB}
              </p>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Winner
              </label>
              <select
                className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3 disabled:opacity-50"
                value={picks[index]?.winner || ""}
                disabled={!picksOpen}
                onChange={(e) => updatePick(index, "winner", e.target.value)}
              >
                <option value="">Select winner</option>
                <option value={fight.fighterA}>{fight.fighterA}</option>
                <option value={fight.fighterB}>{fight.fighterB}</option>
              </select>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Method
              </label>
              <select
                className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3 disabled:opacity-50"
                value={picks[index]?.method || ""}
                disabled={!picksOpen}
                onChange={(e) => updatePick(index, "method", e.target.value)}
              >
                <option value="">Select method</option>
                <option value="K.O/T.K.O">K.O/T.K.O</option>
                <option value="Submission">Submission</option>
                <option value="Decision">Decision</option>
              </select>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Round
              </label>
              <select
                className="w-full rounded border border-blue-900 bg-[#07111f] p-3 disabled:opacity-50"
                value={picks[index]?.round || ""}
                disabled={!picksOpen}
                onChange={(e) => updatePick(index, "round", e.target.value)}
              >
                <option value="">Select round</option>
                <option value="1">Round 1</option>
                <option value="2">Round 2</option>
                <option value="3">Round 3</option>
                <option value="4">Round 4</option>
                <option value="5">Round 5</option>
              </select>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-blue-900 bg-[#0b1d35] p-4">
          <h2 className="mb-3 text-xl font-black">Tiebreaker</h2>

          <p className="mb-3 text-sm text-slate-400">
            Guess when the Main Event will end.
          </p>

          <label className="mb-1 block text-sm font-bold">Round</label>

          <select
            className="mb-3 w-full rounded border border-blue-900 bg-[#07111f] p-3 disabled:opacity-50"
            value={tieBreakerRound}
            disabled={!picksOpen}
            onChange={(e) => setTieBreakerRound(e.target.value)}
          >
            <option value="">Select Round</option>
            <option value="1">Round 1</option>
            <option value="2">Round 2</option>
            <option value="3">Round 3</option>
            <option value="4">Round 4</option>
            <option value="5">Round 5</option>
          </select>

          <label className="mb-1 block text-sm font-bold">Time Remaining</label>

          <input
            className="w-full rounded border border-blue-900 bg-[#07111f] p-3 disabled:opacity-50"
            placeholder=""
            value={tieBreakerTime}
            disabled={!picksOpen}
            onChange={(e) => setTieBreakerTime(e.target.value)}
          />
        </div>

        <button
          disabled={!picksOpen}
          onClick={submitPicks}
          className={`mt-5 w-full rounded-xl p-4 font-black ${
            picksOpen ? "bg-blue-600" : "bg-slate-600"
          }`}
        >
          {picksOpen ? "Submit Picks" : "Picks Locked"}
        </button>

        <a
          href="/"
          className="mt-3 block rounded-xl border border-blue-900 p-4 text-center font-bold text-blue-400"
        >
          Back Home
        </a>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}