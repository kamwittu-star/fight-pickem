"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Entry = {
  playerName: string;
  submittedAt: string;
};

export default function SubmissionsPage() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    async function loadSubmissions() {
      const { data, error } = await supabase
        .from("picks")
        .select("pick_data, created_at")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Supabase submissions load error:", error);
        return;
      }

      const submissions =
        data?.map((row: any) => ({
          playerName: row.pick_data?.playerName || row.player_name || "Unknown",
          submittedAt:
            row.pick_data?.submittedAt || row.created_at || new Date().toISOString(),
        })) || [];

      setEntries(submissions);
    }

    loadSubmissions();

    window.addEventListener("focus", loadSubmissions);

    const refresh = setInterval(loadSubmissions, 5000);

    return () => {
      window.removeEventListener("focus", loadSubmissions);
      clearInterval(refresh);
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <h1 className="text-3xl font-black">Submitted Picks</h1>

        <p className="mt-2 text-slate-400">
          {entries.length} player{entries.length === 1 ? "" : "s"} submitted
        </p>

        <div className="mt-5 space-y-3">
          {entries.length === 0 && (
            <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-slate-400">
              Nobody has submitted picks yet.
            </div>
          )}

          {entries.map((entry, index) => (
            <div
              key={`${entry.playerName}-${index}`}
              className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4"
            >
              <p className="text-lg font-black">
                {index + 1}. {entry.playerName}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Submitted: {new Date(entry.submittedAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        <a
          href="/admin"
          className="mt-5 block rounded-xl border border-blue-900 p-4 text-center font-bold text-blue-400"
        >
          Back to Admin
        </a>
      </div>
    </main>
  );
}