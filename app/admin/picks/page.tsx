"use client";

import { useEffect, useState } from "react";
import BottomNav from "../../components/BottomNav";
import { supabase } from "../../lib/supabase";
import {
  getAdminActiveEventId,
  setActiveEvent,
  setAdminActiveEvent,
} from "../../lib/activeEvents";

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

type AdminEvent = {
  id: number;
  name: string;
  code: string;
  role: "owner" | "admin";
};

type SubmittedPick = {
  id: number;
  playerName: string;
  userId: string | null;
  submittedAt: string;
  submittedByAdmin: boolean;
};

function emptyPick(): Pick {
  return {
    winner: "",
    method: "",
    round: "",
  };
}

export default function AdminPicksPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  const [eventName, setEventName] = useState("Manage Picks");
  const [eventCode, setEventCode] = useState("");
  const [eventRole, setEventRole] = useState<"owner" | "admin">("owner");

  const [fights, setFights] = useState<Fight[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);

  const [playerName, setPlayerName] = useState("");
  const [tieBreakerRound, setTieBreakerRound] = useState("");
  const [tieBreakerTime, setTieBreakerTime] = useState("");

  const [submittedPicks, setSubmittedPicks] = useState<SubmittedPick[]>([]);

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

      await Promise.all([
        loadEvent(eventToLoad.id, eventToLoad.role),
        loadSubmittedPicks(eventToLoad.id),
      ]);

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
      if (a.role === b.role) {
        return b.id - a.id;
      }

      return a.role === "owner" ? -1 : 1;
    });
  }

  async function loadEvent(
    eventId: number,
    role: "owner" | "admin"
  ) {
    setMessage("");

    const { data, error } = await supabase
      .from("events")
      .select("id, event_data")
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

    setSelectedEventId(data.id);
    setEventName(event.eventName || "Manage Picks");
    setEventCode(event.eventCode || "");
    setEventRole(role);

    setFights(savedFights);
    setPicks(savedFights.map(() => emptyPick()));

    setPlayerName("");
    setTieBreakerRound("");
    setTieBreakerTime("");
  }

  async function loadSubmittedPicks(eventId: number) {
    const { data, error } = await supabase
      .from("picks")
      .select("id, user_id, player_name, pick_data, created_at")
      .eq("event_id", eventId)
      .order("created_at", { ascending: true });

    if (error) {
      setMessage(error.message);
      return;
    }

    const loadedPicks: SubmittedPick[] =
      data?.map((row: any) => ({
        id: row.id,
        playerName:
          row.pick_data?.playerName ||
          row.player_name ||
          "Unknown Player",
        userId: row.user_id || null,
        submittedAt:
          row.pick_data?.created_at ||
          row.created_at ||
          new Date().toISOString(),
        submittedByAdmin: row.pick_data?.submittedByAdmin === true,
      })) || [];

    setSubmittedPicks(loadedPicks);
  }

  async function changeSelectedEvent(value: string) {
    const eventId = Number(value);

    if (Number.isNaN(eventId)) return;

    const selectedEvent = events.find((event) => event.id === eventId);

    if (!selectedEvent) return;

    setMessage("");
    setSelectedEventId(eventId);
    setAdminActiveEvent(eventId);
    setActiveEvent(eventId, selectedEvent.code);

    await Promise.all([
      loadEvent(eventId, selectedEvent.role),
      loadSubmittedPicks(eventId),
    ]);
  }

  function updatePick(index: number, field: keyof Pick, value: string) {
    const updated = [...picks];

    updated[index] = {
      ...(updated[index] || emptyPick()),
      [field]: value,
    };

    setPicks(updated);
  }

  async function submitPicksForPlayer() {
    setMessage("");

    if (!selectedEventId) {
      setMessage("No event selected.");
      return;
    }

    const cleanName = playerName.trim();

    if (!cleanName) {
      setMessage("Enter the player's name.");
      return;
    }

    if (fights.length === 0) {
      setMessage("This event has no fights yet.");
      return;
    }

    const hasMissingPick = picks.some(
      (pick) => !pick.winner || !pick.method || !pick.round
    );

    if (hasMissingPick) {
      setMessage("Finish the winner, method, and round for every fight.");
      return;
    }

    if (!tieBreakerRound || !tieBreakerTime.trim()) {
      setMessage("Fill out the main event tiebreaker.");
      return;
    }

    setSaving(true);

    const submittedAt = new Date().toISOString();

    const newEntry = {
      eventId: selectedEventId,
      userId: null,
      playerName: cleanName,
      userEmail: "",
      submittedByAdmin: true,
      submittedByAdminUserId: userId,
      picks,
      tieBreakerRound,
      tieBreakerTime: tieBreakerTime.trim(),
      created_at: submittedAt,
    };

    const { data: existingRows, error: findError } = await supabase
      .from("picks")
      .select("id")
      .eq("event_id", selectedEventId)
      .is("user_id", null)
      .ilike("player_name", cleanName)
      .limit(1);

    if (findError) {
      setSaving(false);
      setMessage(findError.message);
      return;
    }

    const existingPickId = existingRows?.[0]?.id;

    if (existingPickId) {
      const { error } = await supabase
        .from("picks")
        .update({
          player_name: cleanName,
          pick_data: newEntry,
          created_at: submittedAt,
        })
        .eq("id", existingPickId);

      if (error) {
        setSaving(false);
        setMessage(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("picks").insert({
        event_id: selectedEventId,
        user_id: null,
        player_name: cleanName,
        pick_data: newEntry,
        created_at: submittedAt,
      });

      if (error) {
        setSaving(false);
        setMessage(error.message);
        return;
      }
    }

    setSaving(false);

    setMessage(`Picks submitted for ${cleanName}.`);
    setPlayerName("");
    setPicks(fights.map(() => emptyPick()));
    setTieBreakerRound("");
    setTieBreakerTime("");

    await loadSubmittedPicks(selectedEventId);
  }

  async function deleteSubmittedPick(pick: SubmittedPick) {
    const confirmed = window.confirm(
      `Delete picks for "${pick.playerName}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setMessage("");

    const { error } = await supabase
      .from("picks")
      .delete()
      .eq("id", pick.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setSubmittedPicks((currentPicks) =>
      currentPicks.filter(
        (submittedPick) => submittedPick.id !== pick.id
      )
    );

    setMessage(`Deleted picks for ${pick.playerName}.`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">
              Loading admin picks...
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
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Admin Picks
            </p>

            <h1 className="mt-3 text-4xl font-black">
              Log In Required
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              You need admin access before managing player picks.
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
              Admin Picks
            </p>

            <h1 className="mt-3 text-4xl font-black">
              No Events Available
            </h1>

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

          <BottomNav active="admin" />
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
                Admin Picks
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none">
                Manage Picks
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

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Submit For Someone
          </p>

          <h2 className="mt-2 text-2xl font-black">Player Picks</h2>

          <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
            Enter picks for someone who is not submitting through their own
            account.
          </p>

          <label className="mb-2 mt-5 block text-sm font-black text-zinc-400">
            Player Name
          </label>

          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Example: John Smith"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <div className="mt-5 space-y-4">
            {fights.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/50 p-5 text-center">
                <p className="text-lg font-black">No fights added yet</p>

                <p className="mt-2 text-sm font-bold text-zinc-500">
                  Add fights to the event before submitting picks.
                </p>
              </div>
            )}

            {fights.map((fight, index) => {
              const maxRounds = Number(fight.rounds || "3");

              const roundOptions = Array.from(
                { length: maxRounds },
                (_, roundIndex) => String(roundIndex + 1)
              );

              const completed =
                picks[index]?.winner &&
                picks[index]?.method &&
                picks[index]?.round;

              return (
                <div
                  key={index}
                  className="rounded-2xl border border-white/10 bg-black/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-black text-[#d6a84f]">
                        Fight {index + 1}
                      </p>

                      <p className="mt-1 text-lg font-black">
                        {fight.fighterA || "Fighter A"} vs{" "}
                        {fight.fighterB || "Fighter B"}
                      </p>

                      <p className="mt-1 text-sm font-bold text-zinc-500">
                        {fight.weightClass || "Weight class"} •{" "}
                        {fight.rounds || "3"} rounds
                      </p>
                    </div>

                    {completed && (
                      <span className="rounded-full bg-green-400 px-3 py-1 text-xs font-black text-black">
                        DONE
                      </span>
                    )}
                  </div>

                  <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                    Winner
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <PickButton
                      label={fight.fighterA || "Fighter A"}
                      active={picks[index]?.winner === fight.fighterA}
                      onClick={() =>
                        updatePick(index, "winner", fight.fighterA)
                      }
                    />

                    <PickButton
                      label={fight.fighterB || "Fighter B"}
                      active={picks[index]?.winner === fight.fighterB}
                      onClick={() =>
                        updatePick(index, "winner", fight.fighterB)
                      }
                    />
                  </div>

                  <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                    Method
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <PickButton
                      label="KO/TKO"
                      active={picks[index]?.method === "K.O/T.K.O"}
                      onClick={() =>
                        updatePick(index, "method", "K.O/T.K.O")
                      }
                    />

                    <PickButton
                      label="Sub"
                      active={picks[index]?.method === "Submission"}
                      onClick={() =>
                        updatePick(index, "method", "Submission")
                      }
                    />

                    <PickButton
                      label="Decision"
                      active={picks[index]?.method === "Decision"}
                      onClick={() =>
                        updatePick(index, "method", "Decision")
                      }
                    />
                  </div>

                  <p className="mb-2 mt-5 text-sm font-black text-zinc-400">
                    Round
                  </p>

                  <div className="grid grid-cols-5 gap-2">
                    {roundOptions.map((round) => (
                      <PickButton
                        key={round}
                        label={round}
                        active={picks[index]?.round === round}
                        onClick={() =>
                          updatePick(index, "round", round)
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl border border-[#d6a84f]/20 bg-black/50 p-4">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
              Main Event Tiebreaker
            </p>

            <p className="mb-2 mt-4 text-sm font-black text-zinc-400">
              Round
            </p>

            <div className="grid grid-cols-5 gap-2">
              {["1", "2", "3", "4", "5"].map((round) => (
                <PickButton
                  key={round}
                  label={round}
                  active={tieBreakerRound === round}
                  onClick={() => setTieBreakerRound(round)}
                />
              ))}
            </div>

            <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
              Time Remaining
            </label>

            <input
              value={tieBreakerTime}
              onChange={(e) => setTieBreakerTime(e.target.value)}
              placeholder="Example: 2:14"
              className="w-full rounded-2xl border border-white/10 bg-[#0d0d0d] px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
            />
          </div>

          <button
            type="button"
            disabled={saving || fights.length === 0}
            onClick={submitPicksForPlayer}
            className="mt-5 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Submit Picks For Player"}
          </button>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Submitted Picks
          </p>

          <div className="mt-2 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black">
              {submittedPicks.length} Submitted
            </h2>

            <button
              type="button"
              disabled={!selectedEventId}
              onClick={() => {
                if (selectedEventId) {
                  loadSubmittedPicks(selectedEventId);
                }
              }}
              className="rounded-xl border border-white/10 px-3 py-2 text-xs font-black text-zinc-400 active:scale-[0.98]"
            >
              Refresh
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {submittedPicks.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/50 p-5 text-center">
                <p className="text-lg font-black">
                  No picks submitted yet
                </p>
              </div>
            )}

            {submittedPicks.map((pick) => (
              <div
                key={pick.id}
                className="rounded-2xl border border-white/10 bg-black/50 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xl font-black">{pick.playerName}</p>

                    <p className="mt-1 text-xs font-bold text-zinc-500">
                      {pick.submittedByAdmin
                        ? "Submitted by an admin"
                        : "Submitted through user account"}
                    </p>

                    <p className="mt-1 text-xs font-bold text-zinc-600">
                      {formatSubmittedAt(pick.submittedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSubmittedPick(pick)}
                    className="rounded-xl border border-red-500/40 px-3 py-2 text-xs font-black text-red-300 active:scale-[0.98]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/admin"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f]"
          >
            My Events
          </a>

          <a
            href="/results"
            className="rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-400"
          >
            Results
          </a>
        </div>

        <BottomNav active="admin" />
      </div>
    </main>
  );
}

function PickButton({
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
          : "border-white/10 bg-[#151515] text-zinc-300"
      }`}
    >
      {label}
    </button>
  );
}

function formatSubmittedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Submission time unavailable";
  }

  return date.toLocaleString();
}