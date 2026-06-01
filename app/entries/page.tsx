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
  submittedAt?: string;
};

export default function EntriesPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [picksOpen, setPicksOpen] = useState(true);

  useEffect(() => {
    async function loadData() {
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", 1)
        .single();

      if (eventError) {
        console.error("Supabase event load error:", eventError);
      }

      if (eventData?.event_data) {
        setPicksOpen(eventData.event_data.picksOpen ?? true);
      }

      const { data: picksData, error: picksError } = await supabase
        .from("picks")
        .select("pick_data, created_at")
        .order("created_at", { ascending: true });

      if (picksError) {
        console.error("Supabase entries load error:", picksError);
        return;
      }

      const loadedEntries =
        picksData?.map((row: any) => ({
          playerName: row.pick_data?.playerName || "Unknown",
          picks: row.pick_data?.picks || [],
          tieBreakerRound: row.pick_data?.tieBreakerRound || "",
          tieBreakerTime: row.pick_data?.tieBreakerTime || "",
          submittedAt: row.pick_data?.submittedAt || row.created_at,
        })) || [];

      setEntries(loadedEntries);
    }

    loadData();

    window.addEventListener("focus", loadData);

    const refresh = setInterval(loadData, 5000);

    return () => {
      window.removeEventListener("focus", loadData);
      clearInterval(refresh);
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <h1 className="text-3xl font-black">Who Picked What</h1>

        {picksOpen ? (
          <div className="mt-5 rounded-xl border border-yellow-700 bg-yellow-950/40 p-4 text-yellow-200">
            Picks are still open. Player picks will be visible after picks are
            locked.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {entries.length === 0 && (
              <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-slate-400">
                No picks submitted yet.
              </div>
            )}

            {entries.map((entry, index) => (
              <div
                key={`${entry.playerName}-${index}`}
                className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4"
              >
                <p className="text-xl font-black">{entry.playerName}</p>

                <p className="mt-1 text-xs text-slate-400">
                  Submitted:{" "}
                  {entry.submittedAt
                    ? new Date(entry.submittedAt).toLocaleString()
                    : "-"}
                </p>

                <div className="mt-3 space-y-2">
                  {entry.picks.map((pick, fightIndex) => (
                    <div
                      key={fightIndex}
                      className="rounded-lg bg-[#07111f] p-3 text-sm"
                    >
                      <p className="font-black text-blue-400">
                        Fight {fightIndex + 1}
                      </p>

                      <p>Winner: {pick.winner || "-"}</p>
                      <p>Method: {pick.method || "-"}</p>
                      <p>Round: {pick.round || "-"}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-lg border border-blue-900 bg-[#07111f] p-3 text-sm">
                  <p className="font-black text-green-400">Tiebreaker</p>
                  <p>Round: {entry.tieBreakerRound || "-"}</p>
                  <p>Time Remaining: {entry.tieBreakerTime || "-"}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <a
          href="/"
          className="mt-5 block rounded-xl border border-blue-900 p-4 text-center font-bold text-blue-400"
        >
          Back Home
        </a>

        <BottomNav active="leaderboard" />
      </div>
    </main>
  );
}