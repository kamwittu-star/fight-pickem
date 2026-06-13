"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import {
  clearAdminActiveEvent,
  setActiveEvent,
  setAdminActiveEvent,
} from "../lib/activeEvents";

type EventVisibility = "public" | "private";

type AdminEvent = {
  id: number;
  name: string;
  code: string;
  sport: string;
  date: string;
  venue: string;
  status: string;
  picksOpen: boolean;
  fightsCount: number;
  visibility: EventVisibility;
  role: "owner" | "admin";
  createdBy: string | null;
};

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadAdminPage();

    function handleFocus() {
      loadAdminPage();
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  async function loadAdminPage() {
    setLoading(true);
    setMessage("");

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setUserId("");
      setUserEmail("");
      setEvents([]);
      setLoading(false);
      return;
    }

    setUserId(user.id);
    setUserEmail(user.email || "");

    const { data: ownedEvents, error: ownedError } = await supabase
      .from("events")
      .select("id, event_data, created_by, updated_at")
      .eq("created_by", user.id)
      .order("updated_at", { ascending: false });

    if (ownedError) {
      setMessage(ownedError.message);
      setLoading(false);
      return;
    }

    const { data: adminRows, error: adminRowsError } = await supabase
      .from("event_admins")
      .select("event_id")
      .eq("user_id", user.id);

    if (adminRowsError) {
      setMessage(adminRowsError.message);
      setLoading(false);
      return;
    }

    const sharedEventIds =
      adminRows
        ?.map((row: { event_id: number | string }) => Number(row.event_id))
        .filter((eventId: number) => !Number.isNaN(eventId)) || [];

    let sharedEvents: any[] = [];

    if (sharedEventIds.length > 0) {
      const { data: sharedData, error: sharedError } = await supabase
        .from("events")
        .select("id, event_data, created_by, updated_at")
        .in("id", sharedEventIds)
        .order("updated_at", { ascending: false });

      if (sharedError) {
        setMessage(sharedError.message);
        setLoading(false);
        return;
      }

      sharedEvents = sharedData || [];
    }

    const combinedMap = new Map<number, AdminEvent>();

    (ownedEvents || []).forEach((row: any) => {
      combinedMap.set(row.id, buildAdminEvent(row, user.id));
    });

    sharedEvents.forEach((row: any) => {
      if (!combinedMap.has(row.id)) {
        combinedMap.set(row.id, buildAdminEvent(row, user.id));
      }
    });

    const sortedEvents = Array.from(combinedMap.values()).sort((a, b) => {
      if (a.role === b.role) {
        return b.id - a.id;
      }

      return a.role === "owner" ? -1 : 1;
    });

    setEvents(sortedEvents);
    setLoading(false);
  }

  function buildAdminEvent(row: any, currentUserId: string): AdminEvent {
    const event = row.event_data || {};

    return {
      id: Number(row.id),
      name: event.eventName || "Untitled Event",
      code: event.eventCode || "",
      sport: event.sport || "mma",
      date: event.eventDate || "",
      venue: event.eventVenue || "",
      status: event.eventStatus || "open",
      picksOpen: event.picksOpen ?? true,
      fightsCount: Array.isArray(event.fights) ? event.fights.length : 0,
      visibility: event.visibility === "private" ? "private" : "public",
      role: row.created_by === currentUserId ? "owner" : "admin",
      createdBy: row.created_by || null,
    };
  }

  function openEvent(event: AdminEvent) {
    setAdminActiveEvent(event.id);
    setActiveEvent(event.id, event.code);
  }

  async function deleteEvent(event: AdminEvent) {
    setMessage("");

    if (event.role !== "owner") {
      setMessage("Only the original event owner can delete this event.");
      return;
    }

    if (event.status !== "finished") {
      setMessage("Set Admin Status to Finished before deleting this event.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${event.name}" and all submitted picks? This cannot be undone.`
    );

    if (!confirmed) return;

    const { error: picksError } = await supabase
      .from("picks")
      .delete()
      .eq("event_id", event.id);

    if (picksError) {
      setMessage(picksError.message);
      return;
    }

    const { error: eventError } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (eventError) {
      setMessage(eventError.message);
      return;
    }

    clearAdminActiveEvent();

    localStorage.removeItem("pickem-hub-active-event-id");
    localStorage.removeItem("pickem-hub-active-event-code");

    window.dispatchEvent(
      new Event("pickem-hub-admin-events-changed")
    );

    setEvents((currentEvents) =>
      currentEvents.filter(
        (currentEvent) => currentEvent.id !== event.id
      )
    );

    setMessage(`Deleted ${event.name}.`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">
              Loading admin...
            </p>
          </div>

          <BottomNav active="admin" />
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center shadow-2xl shadow-black/40">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Admin
            </p>

            <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
              Log In Required
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              Log in or create an account before managing events.
            </p>

            <a
              href="/login"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
            >
              Log In / Create Account
            </a>
          </section>

          <BottomNav active="profile" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
            Admin
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            My Events
          </h1>

          <p className="mt-2 break-words text-sm font-bold text-zinc-500">
            Logged in as {userEmail}
          </p>

          <a
            href="/admin/mma?new=1"
            className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            Create New MMA Event
          </a>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-[#d6a84f]/30 bg-black/60 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
            {message}
          </div>
        )}

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                Event List
              </p>

              <h2 className="mt-2 text-2xl font-black">
                {events.length} Event{events.length === 1 ? "" : "s"}
              </h2>
            </div>

            <button
              type="button"
              onClick={loadAdminPage}
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-black text-zinc-400 active:scale-[0.98]"
            >
              Refresh
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {events.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/50 p-5 text-center">
                <p className="text-lg font-black">
                  No events yet
                </p>

                <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
                  Create your first event, or ask another owner to add you as an
                  admin.
                </p>
              </div>
            )}

            {events.map((event) => (
              <div
                key={event.id}
                className="rounded-2xl border border-white/10 bg-black/50 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-widest ${
                          event.role === "owner"
                            ? "bg-[#d6a84f] text-black"
                            : "bg-cyan-500/20 text-cyan-300"
                        }`}
                      >
                        {event.role}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-widest ${
                          event.visibility === "private"
                            ? "bg-purple-500/20 text-purple-300"
                            : "bg-blue-500/20 text-blue-300"
                        }`}
                      >
                        {event.visibility}
                      </span>
                    </div>

                    <p className="mt-3 break-words text-xl font-black">
                      {event.name}
                    </p>

                    <p className="mt-2 text-sm font-bold text-zinc-500">
                      {event.date || "Date not set"}
                    </p>

                    <p className="mt-1 text-sm font-bold text-zinc-600">
                      {event.venue || "Venue not set"}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${
                      event.picksOpen
                        ? "bg-green-400 text-black"
                        : "bg-red-600 text-white"
                    }`}
                  >
                    {event.picksOpen ? "OPEN" : "LOCKED"}
                  </span>
                </div>

                {event.visibility === "private" && (
                  <div className="mt-4 rounded-2xl border border-purple-500/20 bg-purple-500/10 p-3">
                    <p className="text-xs font-bold leading-5 text-purple-300">
                      Hidden from the public event list. Players need the event
                      code to join.
                    </p>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <StatBox
                    label="Code"
                    value={event.code || "-"}
                    highlight
                  />

                  <StatBox
                    label="Fights"
                    value={String(event.fightsCount)}
                  />

                  <StatBox
                    label="Status"
                    value={event.status}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <a
                    href="/admin/mma"
                    onClick={() => openEvent(event)}
                    className="rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
                  >
                    Open Event
                  </a>

                  <a
                    href="/admin/picks"
                    onClick={() => openEvent(event)}
                    className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
                  >
                    Picks
                  </a>

                  <a
                    href="/results"
                    onClick={() => openEvent(event)}
                    className="rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-400 active:scale-[0.98]"
                  >
                    Results
                  </a>

                  {event.role === "owner" &&
                  event.status === "finished" ? (
                    <button
                      type="button"
                      onClick={() => deleteEvent(event)}
                      className="rounded-2xl border border-red-500/40 p-4 text-center font-black text-red-300 active:scale-[0.98]"
                    >
                      Delete
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-white/10 p-4 text-center text-xs font-black leading-5 text-zinc-600">
                      {event.role === "owner"
                        ? "Finish event to delete"
                        : "Owner can delete"}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <BottomNav active="admin" />
      </div>
    </main>
  );
}

function StatBox({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#151515] p-3 text-center">
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">
        {label}
      </p>

      <p
        className={`mt-2 break-words text-sm font-black ${
          highlight ? "text-[#d6a84f]" : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}