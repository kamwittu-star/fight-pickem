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

export default function FightCardPage() {
  const [eventName, setEventName] = useState("Cage Of Honor 97");
  const [fights, setFights] = useState<Fight[]>([]);

  useEffect(() => {
    async function loadFightCard() {
      const { data, error } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", 1)
        .single();
        console.log("Fight card data:", data);
console.log("Fight card error:", error);

      if (error) {
        console.error("Supabase fight card load error:", error);
        return;
      }

      if (!data?.event_data) return;

      const event = data.event_data;

      setEventName(event.eventName || "Cage Of Honor 97");
      setFights(event.fights || []);
    }

    loadFightCard();

    window.addEventListener("focus", loadFightCard);

    const refresh = setInterval(loadFightCard, 5000);

    return () => {
      window.removeEventListener("focus", loadFightCard);
      clearInterval(refresh);
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <h1 className="text-3xl font-black">Who’s Fighting</h1>
        <p className="mt-1 text-slate-400">{eventName}</p>

        <div className="mt-5 space-y-3">
          {fights.length === 0 && (
            <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4 text-slate-400">
              No fights added yet.
            </div>
          )}

          {fights.map((fight, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-blue-900 bg-[#0b1d35]"
            >
              <div className="flex justify-between border-b border-blue-900/50 bg-[#081a33] px-4 py-2">
                <p className="text-xs font-black uppercase text-blue-300">
                  Fight {index + 1}
                </p>
                <p className="text-xs text-slate-400">
                  {fight.weightClass || "Weight Class"} • {fight.rounds} Rounds
                </p>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 p-4">
                <p className="text-lg font-black">
                  {fight.fighterA || "Fighter 1"}
                </p>

                <div className="rounded-full border border-slate-600 px-3 py-1 text-xs font-black text-slate-300">
                  VS
                </div>

                <p className="text-right text-lg font-black">
                  {fight.fighterB || "Fighter 2"}
                </p>
              </div>
            </div>
          ))}
        </div>

        <a
          href="/"
          className="mt-5 block rounded-xl border border-blue-900 p-4 text-center font-bold text-blue-400"
        >
          Back Home
        </a>

        <BottomNav active="fight-card" />
      </div>
    </main>
  );
}