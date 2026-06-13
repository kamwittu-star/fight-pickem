"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { getActiveEventId } from "../lib/activeEvents";

type Fight = {
  fighterA: string;
  fighterB: string;
  weightClass: string;
  rounds: string;
};

export default function FightCardPage() {
  const [eventName, setEventName] = useState("MMA Pick’em");
  const [eventDate, setEventDate] = useState("");
  const [eventVenue, setEventVenue] = useState("");
  const [eventStartTime, setEventStartTime] = useState("");
  const [eventCode, setEventCode] = useState("");
  const [picksOpen, setPicksOpen] = useState(true);
  const [fights, setFights] = useState<Fight[]>([]);
  const [fightListOpen, setFightListOpen] = useState(false);

  useEffect(() => {
    async function loadFightCard() {
      const activeEventId = getActiveEventId();

      const { data, error } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", activeEventId)
        .maybeSingle();

      if (error) {
        console.warn("Supabase fight card load warning:", error);
        return;
      }

      if (!data?.event_data) return;

      const event = data.event_data;

      setEventName(event.eventName || "MMA Pick’em");
      setEventDate(event.eventDate || "");
      setEventVenue(event.eventVenue || "");
      setEventStartTime(event.eventStartTime || "");
      setEventCode(event.eventCode || "");
      setPicksOpen(event.picksOpen ?? true);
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
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                Fight Card
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
                {eventName}
              </h1>

              {eventCode && (
                <p className="mt-2 text-xs font-black uppercase tracking-widest text-zinc-600">
                  Code: <span className="text-[#d6a84f]">{eventCode}</span>
                </p>
              )}
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${
                picksOpen ? "bg-green-400 text-black" : "bg-red-600 text-white"
              }`}
            >
              {picksOpen ? "OPEN" : "LOCKED"}
            </span>
          </div>

          <div className="mt-5 rounded-2xl bg-black/60 p-4">
            <p className="text-sm font-bold text-zinc-300">
              {eventDate || "Date not set"}
            </p>

            <p className="mt-1 text-sm font-bold text-zinc-500">
              {eventVenue || "Venue not set"}
            </p>

            <p className="mt-1 text-sm font-bold text-zinc-500">
              First fight: {eventStartTime || "Time not set"}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-black/60 p-4 text-center">
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
                Fights
              </p>
              <p className="mt-1 text-3xl font-black text-[#d6a84f]">
                {fights.length}
              </p>
            </div>

            <div className="rounded-2xl bg-black/60 p-4 text-center">
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
                Status
              </p>
              <p className="mt-2 text-sm font-black text-white">
                {picksOpen ? "Picks Open" : "Picks Locked"}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-5 overflow-hidden rounded-3xl border border-[#d6a84f]/20 bg-[#151515] shadow-xl shadow-black/30">
          <button
            type="button"
            onClick={() => setFightListOpen(!fightListOpen)}
            className="flex w-full items-center justify-between gap-4 bg-black/40 px-5 py-5 text-left active:bg-black/70"
          >
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                Full Card
              </p>

              <h2 className="mt-1 text-2xl font-black">Fight List</h2>

              <p className="mt-1 text-xs font-bold text-zinc-500">
                {fightListOpen
                  ? "Tap to hide fight list"
                  : "Tap to show fight list"}
              </p>
            </div>

            <span
              className={`text-3xl font-black text-[#d6a84f] transition ${
                fightListOpen ? "rotate-90" : ""
              }`}
            >
              ›
            </span>
          </button>

          {fightListOpen && (
            <div className="border-t border-white/10 p-4">
              {fights.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-black/50 p-5 text-center">
                  <p className="text-lg font-black">No fights added yet</p>

                  <p className="mt-2 text-sm font-bold text-zinc-500">
                    The admin needs to add fights before this card is ready.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {fights.map((fight, index) => (
                  <CompactFightRow key={index} fight={fight} index={index} />
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/picks"
            className="rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            Make Picks
          </a>

          <a
            href="/submissions"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Who Submitted
          </a>

          <a
            href="/entries"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Who Picked What
          </a>

          <a
            href="/leaderboard"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Leaderboard
          </a>
        </section>

        <a
          href="/mma"
          className="mt-5 block rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-400 active:scale-[0.98]"
        >
          Back to Events
        </a>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function CompactFightRow({ fight, index }: { fight: Fight; index: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/50 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Fight {index + 1}
          </p>

          <h3 className="mt-2 text-xl font-black leading-tight">
            {fight.fighterA || "Fighter 1"} vs {fight.fighterB || "Fighter 2"}
          </h3>

          <p className="mt-2 text-sm font-bold text-zinc-500">
            {fight.weightClass || "Weight class"} • {fight.rounds || "3"} rounds
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#d6a84f] text-lg font-black text-black">
          {index + 1}
        </div>
      </div>
    </div>
  );
}