"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import {
  getAdminActiveEventId,
  setActiveEvent,
  setAdminActiveEvent,
} from "../lib/activeEvents";

type Fight = {
  fighterA: string;
  fighterB: string;
  weightClass: string;
  rounds: string;
};

type FightResult = {
  winner: string;
  method: string;
  round: string;
};

type AdminEvent = {
  id: number;
  name: string;
  code: string;
  role: "owner" | "admin";
};

function emptyResult(): FightResult {
  return {
    winner: "",
    method: "",
    round: "",
  };
}

export default function ResultsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  const [eventName, setEventName] = useState("Fight Results");
  const [eventCode, setEventCode] = useState("");
  const [eventRole, setEventRole] = useState<"owner" | "admin">("owner");

  const [fights, setFights] = useState<Fight[]>([]);
  const [results, setResults] = useState<FightResult[]>([]);

  const [tieBreakerRound, setTieBreakerRound] = useState("");
  const [tieBreakerTime, setTieBreakerTime] = useState("");

  useEffect(() => {
    async function startPage() {
      setLoading(true);
      setMessage("");

      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      if (!user) {
        setUserId("");
        setEvents([]);
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const accessibleEvents = await loadAccessibleEvents(user.id);

      setEvents(accessibleEvents);

      if (accessibleEvents.length === 0) {
        setLoading(false);
        return;
      }

      const savedEventId = getAdminActiveEventId();

      const matchedEvent = accessibleEvents.find(
        (event) => event.id === savedEventId
      );

      const eventToLoad = matchedEvent || accessibleEvents[0];

      setSelectedEventId(eventToLoad.id);
      setAdminActiveEvent(eventToLoad.id);
      setActiveEvent(eventToLoad.id, eventToLoad.code);

      await loadEventResults(eventToLoad.id, eventToLoad.role);

      setLoading(false);
    }

    startPage();
  }, []);

  async function loadAccessibleEvents(
    currentUserId: string
  ): Promise<AdminEvent[]> {
    const { data: ownedRows, error: ownedError } = await supabase
      .from("events")
      .select("id, event_data, created_by, updated_at")
      .eq("created_by", currentUserId)
      .order("updated_at", { ascending: false });

    if (ownedError) {
      setMessage(ownedError.message);
      return [];
    }

    const { data: adminRows, error: adminError } = await supabase
      .from("event_admins")
      .select("event_id")
      .eq("user_id", currentUserId);

    if (adminError) {
      setMessage(adminError.message);
      return [];
    }

    const sharedEventIds =
      adminRows
        ?.map((row: any) => Number(row.event_id))
        .filter((eventId) => !Number.isNaN(eventId)) || [];

    let sharedRows: any[] = [];

    if (sharedEventIds.length > 0) {
      const { data, error } = await supabase
        .from("events")
        .select("id, event_data, created_by, updated_at")
        .in("id", sharedEventIds)
        .order("updated_at", { ascending: false });

      if (error) {
        setMessage(error.message);
        return [];
      }

      sharedRows = data || [];
    }

    const eventMap = new Map<number, AdminEvent>();

    (ownedRows || []).forEach((row: any) => {
      const sport = row.event_data?.sport || "mma";

      if (sport !== "mma") return;

      eventMap.set(row.id, {
        id: row.id,
        name: row.event_data?.eventName || "Untitled MMA Event",
        code: row.event_data?.eventCode || "",
        role: "owner",
      });
    });

    sharedRows.forEach((row: any) => {
      const sport = row.event_data?.sport || "mma";

      if (sport !== "mma") return;

      if (!eventMap.has(row.id)) {
        eventMap.set(row.id, {
          id: row.id,
          name: row.event_data?.eventName || "Untitled MMA Event",
          code: row.event_data?.eventCode || "",
          role: "admin",
        });
      }
    });

    return Array.from(eventMap.values()).sort((a, b) => {
      if (a.role === b.role) return b.id - a.id;
      return a.role === "owner" ? -1 : 1;
    });
  }

  async function loadEventResults(
    eventId: number,
    role?: "owner" | "admin"
  ) {
    setMessage("");

    const { data, error } = await supabase
      .from("events")
      .select("id, event_data, results_data, tiebreaker_data")
      .eq("id", eventId)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
      return;
    }

    if (!data) {
      setMessage("Could not load that event.");
      return;
    }

    const event = data.event_data || {};
    const savedFights: Fight[] = event.fights || [];
    const savedResults: FightResult[] = Array.isArray(data.results_data)
      ? data.results_data
      : [];

    const completeResults = savedFights.map((_, index) => {
      return savedResults[index] || emptyResult();
    });

    const selectedEvent = events.find((eventItem) => eventItem.id === eventId);

    setSelectedEventId(eventId);
    setEventName(event.eventName || "Fight Results");
    setEventCode(event.eventCode || "");
    setEventRole(role || selectedEvent?.role || "admin");

    setFights(savedFights);
    setResults(completeResults);

    setTieBreakerRound(data.tiebreaker_data?.round || "");
    setTieBreakerTime(data.tiebreaker_data?.time || "");
  }

  async function changeSelectedEvent(value: string) {
    const eventId = Number(value);

    if (Number.isNaN(eventId)) return;

    const selectedEvent = events.find((event) => event.id === eventId);

    if (!selectedEvent) return;

    setSelectedEventId(eventId);
    setAdminActiveEvent(eventId);
    setActiveEvent(eventId, selectedEvent.code);

    await loadEventResults(eventId, selectedEvent.role);
  }

  function updateResult(
    index: number,
    field: keyof FightResult,
    value: string
  ) {
    const updated = [...results];

    updated[index] = {
      ...(updated[index] || emptyResult()),
      [field]: value,
    };

    setResults(updated);
  }

  async function saveResults() {
    setMessage("");

    if (!selectedEventId) {
      setMessage("No event selected.");
      return;
    }

    if (fights.length === 0) {
      setMessage("This event does not have any fights yet.");
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("events")
      .update({
        results_data: results,
        tiebreaker_data: {
          round: tieBreakerRound,
          time: tieBreakerTime.trim(),
        },
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedEventId);

    setSaving(false);

    if (error) {
      console.error("Results save error:", error);
      setMessage(error.message);
      return;
    }

    window.dispatchEvent(new Event("pickem-hub-admin-events-changed"));
    setMessage("Results saved.");
  }

  function clearResults() {
    const confirmed = window.confirm(
      `Clear all saved results for "${eventName}"?`
    );

    if (!confirmed) return;

    setResults(fights.map(() => emptyResult()));
    setTieBreakerRound("");
    setTieBreakerTime("");
    setMessage(
      "Results cleared on this page. Tap Save Results to update the event."
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">Loading results...</p>
          </div>

          <BottomNav active="results" />
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Results
            </p>

            <h1 className="mt-3 text-4xl font-black">Log In Required</h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              You need admin access to enter event results.
            </p>

            <a
              href="/login"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black"
            >
              Log In
            </a>
          </section>

          <BottomNav active="profile" />
        </div>
      </main>
    );
  }

  if (events.length === 0) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Results
            </p>

            <h1 className="mt-3 text-4xl font-black">No Events Available</h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              Create an event or ask an event owner to add you as an admin.
            </p>

            <a
              href="/admin/mma?new=1"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black"
            >
              Create Event
            </a>
          </section>

          <BottomNav active="results" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                Results Admin
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none">
                Enter Results
              </h1>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-black uppercase ${
                eventRole === "owner"
                  ? "bg-[#d6a84f] text-black"
                  : "bg-blue-500/20 text-blue-300"
              }`}
            >
              {eventRole}
            </span>
          </div>

          <label className="mb-2 mt-5 block text-sm font-black text-zinc-400">
            Select Event
          </label>

          <select
            value={selectedEventId || ""}
            onChange={(e) => changeSelectedEvent(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none focus:border-[#d6a84f]"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
                {event.code ? ` - ${event.code}` : ""}
                {event.role === "admin" ? " - Shared Admin" : ""}
              </option>
            ))}
          </select>

          <div className="mt-4 rounded-2xl bg-black/60 p-4">
            <p className="text-xl font-black">{eventName}</p>

            {eventCode && (
              <p className="mt-1 text-sm font-black text-[#d6a84f]">
                Code: {eventCode}
              </p>
            )}

            <p className="mt-1 text-sm font-bold text-zinc-500">
              {fights.length} fight{fights.length === 1 ? "" : "s"}
            </p>
          </div>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-[#d6a84f]/30 bg-black/60 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
            {message}
          </div>
        )}

        <section className="mt-5 space-y-4">
          {fights.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
              <p className="text-lg font-black">No fights added yet</p>

              <p className="mt-2 text-sm font-bold text-zinc-500">
                Add the fight card before entering results.
              </p>
            </div>
          )}

          {fights.map((fight, index) => {
            const maxRounds = Number(fight.rounds || "3");

            const roundOptions = Array.from(
              { length: maxRounds },
              (_, roundIndex) => String(roundIndex + 1)
            );

            return (
              <div
                key={index}
                className="rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30"
              >
                <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                  Fight {index + 1}
                </p>

                <h2 className="mt-2 text-2xl font-black leading-tight">
                  {fight.fighterA || "Fighter A"} vs{" "}
                  {fight.fighterB || "Fighter B"}
                </h2>

                <p className="mt-2 text-sm font-bold text-zinc-500">
                  {fight.weightClass || "Weight class"} •{" "}
                  {fight.rounds || "3"} rounds
                </p>

                <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                  Winner
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <ResultButton
                    label={fight.fighterA || "Fighter A"}
                    active={results[index]?.winner === fight.fighterA}
                    onClick={() =>
                      updateResult(index, "winner", fight.fighterA)
                    }
                  />

                  <ResultButton
                    label={fight.fighterB || "Fighter B"}
                    active={results[index]?.winner === fight.fighterB}
                    onClick={() =>
                      updateResult(index, "winner", fight.fighterB)
                    }
                  />
                </div>

                <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                  Method
                </p>

                <div className="grid grid-cols-3 gap-2">
                  <ResultButton
                    label="KO/TKO"
                    active={results[index]?.method === "K.O/T.K.O"}
                    onClick={() =>
                      updateResult(index, "method", "K.O/T.K.O")
                    }
                  />

                  <ResultButton
                    label="Sub"
                    active={results[index]?.method === "Submission"}
                    onClick={() =>
                      updateResult(index, "method", "Submission")
                    }
                  />

                  <ResultButton
                    label="Decision"
                    active={results[index]?.method === "Decision"}
                    onClick={() =>
                      updateResult(index, "method", "Decision")
                    }
                  />
                </div>

                <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                  Round
                </p>

                <div className="grid grid-cols-5 gap-2">
                  {roundOptions.map((round) => (
                    <ResultButton
                      key={round}
                      label={round}
                      active={results[index]?.round === round}
                      onClick={() => updateResult(index, "round", round)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Main Event Tiebreaker Result
          </p>

          <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
            Winning Round
          </p>

          <div className="grid grid-cols-5 gap-2">
            {["1", "2", "3", "4", "5"].map((round) => (
              <ResultButton
                key={round}
                label={round}
                active={tieBreakerRound === round}
                onClick={() => setTieBreakerRound(round)}
              />
            ))}
          </div>

          <label className="mb-2 mt-5 block text-sm font-black text-zinc-400">
            Time Remaining
          </label>

          <input
            value={tieBreakerTime}
            onChange={(e) => setTieBreakerTime(e.target.value)}
            placeholder="Example: 2:14"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />
        </section>

        <button
          type="button"
          disabled={saving || fights.length === 0}
          onClick={saveResults}
          className="mt-5 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? "Saving Results..." : "Save Results"}
        </button>

        <button
          type="button"
          onClick={clearResults}
          className="mt-3 w-full rounded-2xl border border-red-500/40 p-4 font-black text-red-300 active:scale-[0.98]"
        >
          Clear Results
        </button>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <a
            href="/admin"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f]"
          >
            My Events
          </a>

          <a
            href="/admin/picks"
            className="rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-400"
          >
            Manage Picks
          </a>
        </div>

        <BottomNav active="results" />
      </div>
    </main>
  );
}

function ResultButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={!label}
      onClick={onClick}
      className={`min-h-12 rounded-2xl border px-3 py-3 text-sm font-black active:scale-[0.97] disabled:opacity-50 ${
        active
          ? "border-[#d6a84f] bg-[#d6a84f] text-black"
          : "border-white/10 bg-black/60 text-zinc-300"
      }`}
    >
      {label}
    </button>
  );
}