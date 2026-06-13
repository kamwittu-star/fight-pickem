"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { setActiveEvent } from "../lib/activeEvents";

type JoinedEvent = {
  id: number;
  name: string;
  code: string;
  date: string;
  venue: string;
  startTime: string;
  visibility: "public" | "private";
  picksOpen: boolean;
  fightsCount: number;
};

export default function JoinEventPage() {
  const router = useRouter();

  const [eventCode, setEventCode] = useState("");
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [foundEvent, setFoundEvent] = useState<JoinedEvent | null>(null);

  useEffect(() => {
    const savedCode = localStorage.getItem("pickem-hub-active-event-code");

    if (savedCode) {
      setEventCode(savedCode);
    }
  }, []);

  async function findEvent(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    setMessage("");
    setFoundEvent(null);

    const cleanCode = eventCode.trim().toUpperCase();

    if (!cleanCode) {
      setMessage("Enter an event code.");
      return;
    }

    setSearching(true);

    const { data, error } = await supabase
      .from("events")
      .select("id, event_data")
      .contains("event_data", {
        eventCode: cleanCode,
      })
      .maybeSingle();

    setSearching(false);

    if (error) {
      console.error("Event code search error:", error);

      if (error.code === "PGRST116") {
        setMessage("No event was found with that code.");
      } else {
        setMessage("There was a problem searching for that event.");
      }

      return;
    }

    if (!data) {
      setMessage("No event was found with that code.");
      return;
    }

    const eventData = data.event_data || {};

    const matchedEvent: JoinedEvent = {
      id: Number(data.id),
      name: eventData.eventName || "Untitled Event",
      code: eventData.eventCode || cleanCode,
      date: eventData.eventDate || "",
      venue: eventData.eventVenue || "",
      startTime: eventData.eventStartTime || "",
      visibility:
        eventData.visibility === "private" ? "private" : "public",
      picksOpen: eventData.picksOpen ?? true,
      fightsCount: Array.isArray(eventData.fights)
        ? eventData.fights.length
        : 0,
    };

    setFoundEvent(matchedEvent);
    setEventCode(matchedEvent.code);
    setMessage("");
  }

  function openEvent() {
    if (!foundEvent) return;

    setActiveEvent(foundEvent.id, foundEvent.code);
    router.push("/fight-card");
  }

  function makePicks() {
    if (!foundEvent) return;

    setActiveEvent(foundEvent.id, foundEvent.code);
    router.push("/picks");
  }

  function clearSearch() {
    setFoundEvent(null);
    setMessage("");
    setEventCode("");
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
            Join Event
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            Enter Event Code
          </h1>

          <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
            Enter the exact code from the event owner. This works for both
            public and private events.
          </p>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold leading-6 text-red-300">
            {message}
          </div>
        )}

        {!foundEvent && (
          <form
            onSubmit={findEvent}
            className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30"
          >
            <label className="mb-2 block text-sm font-black text-zinc-400">
              Event Code
            </label>

            <input
              value={eventCode}
              onChange={(event) => {
                setEventCode(event.target.value.toUpperCase());
                setMessage("");
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Enter 6-digit code"
              className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-5 text-center text-3xl font-black tracking-[0.25em] text-white outline-none placeholder:text-base placeholder:tracking-normal placeholder:text-zinc-600 focus:border-[#d6a84f]"
            />

            <button
              type="submit"
              disabled={searching}
              className="mt-4 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black active:scale-[0.98] disabled:opacity-50"
            >
              {searching ? "Searching..." : "Find Event"}
            </button>

            <div className="mt-5 rounded-2xl border border-white/10 bg-black/50 p-4">
              <p className="text-sm font-black text-white">
                Joining a private event
              </p>

              <p className="mt-2 text-xs font-bold leading-5 text-zinc-500">
                Private events are hidden from the public event list. The exact
                event code is required to find them.
              </p>
            </div>
          </form>
        )}

        {foundEvent && (
          <section className="mt-5 rounded-3xl border border-[#d6a84f]/30 bg-[#151515] p-5 shadow-xl shadow-black/30">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                  Event Found
                </p>

                <h2 className="mt-3 break-words text-3xl font-black leading-tight">
                  {foundEvent.name}
                </h2>

                <p className="mt-3 text-sm font-bold text-zinc-400">
                  {foundEvent.date || "Date not set"}
                </p>

                <p className="mt-1 text-sm font-bold text-zinc-500">
                  {foundEvent.venue || "Venue not set"}
                </p>

                <p className="mt-1 text-sm font-bold text-zinc-600">
                  First fight: {foundEvent.startTime || "Time not set"}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    foundEvent.visibility === "private"
                      ? "bg-purple-500/20 text-purple-300"
                      : "bg-blue-500/20 text-blue-300"
                  }`}
                >
                  {foundEvent.visibility === "private"
                    ? "PRIVATE"
                    : "PUBLIC"}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    foundEvent.picksOpen
                      ? "bg-green-400 text-black"
                      : "bg-red-600 text-white"
                  }`}
                >
                  {foundEvent.picksOpen ? "OPEN" : "LOCKED"}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-center">
                <p className="text-xs font-black uppercase tracking-widest text-zinc-600">
                  Code
                </p>

                <p className="mt-2 text-xl font-black tracking-widest text-[#d6a84f]">
                  {foundEvent.code}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-center">
                <p className="text-xs font-black uppercase tracking-widest text-zinc-600">
                  Fights
                </p>

                <p className="mt-2 text-xl font-black">
                  {foundEvent.fightsCount}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openEvent}
              className="mt-5 w-full rounded-2xl border border-[#d6a84f]/30 p-4 font-black text-[#d6a84f] active:scale-[0.98]"
            >
              View Fight Card
            </button>

            <button
              type="button"
              disabled={!foundEvent.picksOpen}
              onClick={makePicks}
              className={`mt-3 w-full rounded-2xl p-5 text-lg font-black active:scale-[0.98] disabled:opacity-50 ${
                foundEvent.picksOpen
                  ? "bg-[#d6a84f] text-black"
                  : "bg-zinc-800 text-zinc-500"
              }`}
            >
              {foundEvent.picksOpen ? "Make Picks" : "Picks Locked"}
            </button>

            <button
              type="button"
              onClick={clearSearch}
              className="mt-3 w-full rounded-2xl border border-white/10 p-4 font-black text-zinc-500 active:scale-[0.98]"
            >
              Enter Different Code
            </button>
          </section>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/mma"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Public Events
          </a>

          <a
            href="/"
            className="rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-500 active:scale-[0.98]"
          >
            Home
          </a>
        </div>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}