"use client";

import { useEffect, useMemo, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { setActiveEvent } from "../lib/activeEvents";

type MMAEvent = {
  id: number;
  name: string;
  code: string;
  date: string;
  venue: string;
  startTime: string;
  entryFee: string;
  status: string;
  picksOpen: boolean;
  fightsCount: number;
  submissionsCount: number;
  visibility: "public" | "private";
};

export default function MMAPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState<MMAEvent[]>([]);
  const [searchText, setSearchText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadEvents();

    function handleFocus() {
      loadEvents(false);
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  async function loadEvents(showLoading = true) {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setMessage("");

    const { data, error } = await supabase
      .from("events")
      .select("id, event_data, updated_at")
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("MMA events load error:", error);
      setMessage(error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const publicMMAEvents =
      data?.filter((row: any) => {
        const sport = row.event_data?.sport || "mma";
        const visibility = row.event_data?.visibility || "public";

        return sport === "mma" && visibility === "public";
      }) || [];

    const loadedEvents = await Promise.all(
      publicMMAEvents.map(async (row: any): Promise<MMAEvent> => {
        const event = row.event_data || {};

        const { data: submissionRows, error: submissionsError } =
          await supabase.rpc("get_event_submissions", {
            p_event_id: row.id,
          });

        if (submissionsError) {
          console.warn(
            `Submission count warning for event ${row.id}:`,
            submissionsError
          );
        }

        return {
          id: Number(row.id),
          name: event.eventName || "Untitled MMA Event",
          code: event.eventCode || "",
          date: event.eventDate || "",
          venue: event.eventVenue || "",
          startTime: event.eventStartTime || "",
          entryFee: event.entryFee || "0",
          status: event.eventStatus || "open",
          picksOpen: event.picksOpen ?? true,
          fightsCount: Array.isArray(event.fights)
            ? event.fights.length
            : 0,
          submissionsCount: submissionRows?.length || 0,
          visibility:
            event.visibility === "private" ? "private" : "public",
        };
      })
    );

    setEvents(loadedEvents);
    setLoading(false);
    setRefreshing(false);
  }

  const filteredEvents = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    if (!search) {
      return events;
    }

    return events.filter((event) => {
      return (
        event.name.toLowerCase().includes(search) ||
        event.date.toLowerCase().includes(search) ||
        event.venue.toLowerCase().includes(search)
      );
    });
  }, [events, searchText]);

  function chooseEvent(event: MMAEvent) {
    setActiveEvent(event.id, event.code);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">
              Loading MMA events...
            </p>
          </div>

          <BottomNav active="picks" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                MMA Pick’em
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
                Fight Events
              </h1>

              <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
                Browse public events or join a private event using its code.
              </p>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadEvents(false)}
              className="shrink-0 rounded-2xl border border-white/10 px-3 py-3 text-xs font-black text-zinc-400 active:scale-[0.98] disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          <a
            href="/join"
            className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            Join Event With Code
          </a>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold leading-6 text-red-300">
            {message}
          </div>
        )}

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <label className="mb-2 block text-sm font-black text-zinc-400">
            Search Public Events
          </label>

          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search event, date, or venue"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-zinc-500">
              {filteredEvents.length} public event
              {filteredEvents.length === 1 ? "" : "s"}
            </p>

            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-black text-blue-300">
              PUBLIC ONLY
            </span>
          </div>
        </section>

        <section className="mt-5 space-y-4">
          {filteredEvents.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center shadow-xl shadow-black/30">
              <p className="text-xl font-black">
                No public events found
              </p>

              <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
                Private events do not appear here. Enter the event code to
                open one.
              </p>

              <a
                href="/join"
                className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
              >
                Enter Event Code
              </a>
            </div>
          )}

          {filteredEvents.map((event) => (
            <article
              key={event.id}
              className="rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-500/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-blue-300">
                      Public
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                        event.picksOpen
                          ? "bg-green-400 text-black"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      {event.picksOpen ? "Picks Open" : "Picks Locked"}
                    </span>
                  </div>

                  <h2 className="mt-4 break-words text-2xl font-black leading-tight">
                    {event.name}
                  </h2>

                  <p className="mt-3 text-sm font-bold text-zinc-400">
                    {event.date || "Date not set"}
                  </p>

                  <p className="mt-1 text-sm font-bold text-zinc-500">
                    {event.venue || "Venue not set"}
                  </p>

                  <p className="mt-1 text-sm font-bold text-zinc-600">
                    First fight: {event.startTime || "Time not set"}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <StatBox
                  label="Fights"
                  value={String(event.fightsCount)}
                />

                <StatBox
                  label="Submitted"
                  value={String(event.submissionsCount)}
                />

                <StatBox
                  label="Entry"
                  value={
                    Number(event.entryFee) > 0
                      ? `$${event.entryFee}`
                      : "Free"
                  }
                />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <a
                  href="/fight-card"
                  onClick={() => chooseEvent(event)}
                  className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
                >
                  View Card
                </a>

                <a
                  href="/picks"
                  onClick={() => chooseEvent(event)}
                  className={`rounded-2xl p-4 text-center font-black active:scale-[0.98] ${
                    event.picksOpen
                      ? "bg-[#d6a84f] text-black"
                      : "bg-zinc-800 text-zinc-500"
                  }`}
                >
                  {event.picksOpen ? "Make Picks" : "Picks Locked"}
                </a>
              </div>
            </article>
          ))}
        </section>

        <a
          href="/"
          className="mt-5 block rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-500 active:scale-[0.98]"
        >
          Back Home
        </a>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function StatBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/50 p-3 text-center">
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-black text-white">
        {value}
      </p>
    </div>
  );
}