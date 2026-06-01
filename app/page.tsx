"use client";

import { useEffect, useState } from "react";
import BottomNav from "./components/BottomNav";
import { supabase } from "./lib/supabase";

const PICKS_KEY = "fight-pickem-picks";

export default function HomePage() {
  const [eventName, setEventName] = useState("Cage Of Honor 97");
  const [eventDate, setEventDate] = useState("Saturday, July 25");
  const [eventVenue, setEventVenue] = useState("AC Brase Arena");
  const [eventStartTime, setEventStartTime] = useState("7:00 PM");
  const [eventDateTime, setEventDateTime] = useState("2026-07-25T19:00");
  const [entryFee, setEntryFee] = useState("0");
  const [fightCount, setFightCount] = useState(0);
  const [playerCount, setPlayerCount] = useState(0);
  const [picksOpen, setPicksOpen] = useState(true);
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    async function loadData() {
      const { data, error } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", 1)
        .single();

      if (error) {
        console.error("Supabase load error:", error);
      }

      if (data?.event_data) {
        const event = data.event_data;

        setEventName(event.eventName || "Cage Of Honor 97");
        setEventDate(event.eventDate || "Saturday, July 25");
        setEventVenue(event.eventVenue || "AC Brase Arena");
        setEventStartTime(event.eventStartTime || "7:00 PM");
        setEventDateTime(event.eventDateTime || "2026-07-25T19:00");
        setEntryFee(event.entryFee || "0");
        setFightCount(event.fights?.length || 0);
        setPicksOpen(event.picksOpen ?? true);
      }

      const savedPicks = localStorage.getItem(PICKS_KEY);
      const entries = savedPicks ? JSON.parse(savedPicks) : [];
      setPlayerCount(entries.length);
    }

    loadData();

    window.addEventListener("focus", loadData);

    const refresh = setInterval(loadData, 5000);

    return () => {
      window.removeEventListener("focus", loadData);
      clearInterval(refresh);
    };
  }, []);

  useEffect(() => {
    function updateCountdown() {
      const eventDate = new Date(eventDateTime);
      const now = new Date();

      const difference = eventDate.getTime() - now.getTime();

      if (difference <= 0) {
        setTimeLeft("Event Started");
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / (1000 * 60)) % 60);
      const seconds = Math.floor((difference / 1000) % 60);

      setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }

    updateCountdown();

    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);
  }, [eventDateTime]);

  const pot = Number(entryFee || 0) * playerCount;

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-40">
        <div className="rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5">
          <p className="text-xs font-black uppercase tracking-widest text-blue-400">
            Upcoming Event
          </p>

          <div className="mt-1 flex items-center justify-between gap-3">
            <h1 className="text-3xl font-black">{eventName}</h1>

            <span
              className={`shrink-0 rounded px-3 py-1 text-xs font-black ${
                picksOpen ? "bg-green-500 text-black" : "bg-red-600 text-white"
              }`}
            >
              {picksOpen ? "OPEN" : "LOCKED"}
            </span>
          </div>

          <p className="mt-2 text-sm font-bold text-slate-300">
            {eventDate} • {eventVenue}
          </p>

          <p className="text-sm font-bold text-slate-400">
            First fight at {eventStartTime}
          </p>

          <div className="mt-4 rounded-xl bg-[#07111f] p-4 text-center">
            <p className="text-xs font-bold uppercase text-slate-400">
              Picks Close In
            </p>

            <p className="text-2xl font-black text-green-400">{timeLeft}</p>
          </div>
        </div>

        <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-3 text-center">
            <p className="text-xs text-slate-400">Entry</p>
            <p className="text-2xl font-black">${entryFee}</p>
          </div>

          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-3 text-center">
            <p className="text-xs text-slate-400">Pot</p>
            <p className="text-2xl font-black text-green-400">${pot}</p>
          </div>

          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-3 text-center">
            <p className="text-xs text-slate-400">Players</p>
            <p className="text-2xl font-black">{playerCount}</p>
          </div>

          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-3 text-center">
            <p className="text-xs text-slate-400">Fights</p>
            <p className="text-2xl font-black">{fightCount}</p>
          </div>
        </section>

        <section className="mt-5 space-y-3 pb-32">
          <a
            href="/picks"
            className="block rounded-2xl bg-blue-600 p-5 font-black text-white"
          >
            🥊 Submit Picks
            <span className="mt-1 block text-sm font-bold text-blue-100">
              Pick winners, method, and round
            </span>
          </a>

          <a
            href="/fight-card"
            className="block rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5 font-black"
          >
            📋 Who’s Fighting
            <span className="mt-1 block text-sm font-bold text-slate-400">
              View the full fight card
            </span>
          </a>

          <a
            href="/submissions"
            className="block rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5 font-black"
          >
            ✅ Who Submitted
            <span className="mt-1 block text-sm font-bold text-slate-400">
              See who has entered picks
            </span>
          </a>

          <a
            href="/entries"
            className="block rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5 font-black"
          >
            👀 Who Picked What
            <span className="mt-1 block text-sm font-bold text-slate-400">
              View every player's picks
            </span>
          </a>

          <a
            href="/leaderboard"
            className="block rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5 font-black"
          >
            🏆 Leaderboard
            <span className="mt-1 block text-sm font-bold text-slate-400">
              View standings and scores
            </span>
          </a>

          <a
            href="/archive"
            className="block rounded-2xl border border-blue-900/60 bg-[#0b1d35] p-5 font-black"
          >
            📂 Previous Events
            <span className="mt-1 block text-sm font-bold text-slate-400">
              View archived fight nights
            </span>
          </a>

          <a
            href="/admin"
            className="block rounded-2xl border border-blue-900/60 bg-[#081a33] p-5 font-black text-blue-400"
          >
            ⚙️ Admin
            <span className="mt-1 block text-sm font-bold text-slate-400">
              Manage event settings and fights
            </span>
          </a>
        </section>

        <BottomNav active="home" />
      </div>
    </main>
  );
}