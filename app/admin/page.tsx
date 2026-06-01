"use client";

import { useEffect, useRef, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";

const PICKS_KEY = "fight-pickem-picks";
const RESULTS_KEY = "fight-pickem-results";
const TIEBREAKER_KEY = "fight-pickem-tiebreaker";
const ARCHIVE_KEY = "fight-pickem-archive";
const ADMIN_PASSWORD = "1234";
const AUTH_KEY = "fight-pickem-admin-auth";
const AUTH_TIME_MS = 2 * 60 * 60 * 1000;

type Fight = {
  fighterA: string;
  fighterB: string;
  weightClass: string;
  rounds: string;
};

type Result = {
  winner: string;
  method: string;
  round: string;
};

type EventStatus = "open" | "locked" | "complete";

export default function AdminPage() {
  const loadedRef = useRef(false);

  const [eventName, setEventName] = useState("Cage Of Honor 97");
  const [eventDate, setEventDate] = useState("Saturday, July 25");
  const [eventVenue, setEventVenue] = useState("AC Brase Arena");
  const [eventStartTime, setEventStartTime] = useState("7:00 PM");
  const [eventDateTime, setEventDateTime] = useState("2026-07-25T19:00");
  const [entryFee, setEntryFee] = useState("5");
  const [picksOpen, setPicksOpen] = useState(true);
  const [eventStatus, setEventStatus] = useState<EventStatus>("open");
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");

  const [firstPlacePercent, setFirstPlacePercent] = useState("70");
  const [secondPlacePercent, setSecondPlacePercent] = useState("20");
  const [thirdPlacePercent, setThirdPlacePercent] = useState("10");

  const [fights, setFights] = useState<Fight[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [tieBreakerRound, setTieBreakerRound] = useState("");
  const [tieBreakerTime, setTieBreakerTime] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(AUTH_KEY);

    if (!saved) return;

    const loginTime = Number(saved);

    if (Date.now() - loginTime < AUTH_TIME_MS) {
      setAuthenticated(true);
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  }, []);

  useEffect(() => {
    async function loadEvent() {
      const { data, error } = await supabase
        .from("events")
        .select("event_data, results_data, tiebreaker_data")
        .eq("id", 1)
        .single();

      if (error) {
        console.error("Supabase load error:", error);
        loadedRef.current = true;
        return;
      }

      if (data?.event_data) {
        const event = data.event_data;

        setEventName(event.eventName ?? "Cage Of Honor 97");
        setEventDate(event.eventDate ?? "Saturday, July 25");
        setEventVenue(event.eventVenue ?? "AC Brase Arena");
        setEventStartTime(event.eventStartTime ?? "7:00 PM");
        setEventDateTime(event.eventDateTime ?? "2026-07-25T19:00");
        setEntryFee(event.entryFee ?? "5");
        setPicksOpen(event.picksOpen ?? true);
        setEventStatus(event.eventStatus ?? "open");
        setFirstPlacePercent(event.firstPlacePercent ?? "70");
        setSecondPlacePercent(event.secondPlacePercent ?? "20");
        setThirdPlacePercent(event.thirdPlacePercent ?? "10");
        setFights(event.fights ?? []);
      }

      if (data?.results_data) {
        setResults(data.results_data);
      }

      if (data?.tiebreaker_data) {
        setTieBreakerRound(data.tiebreaker_data.round || "");
        setTieBreakerTime(data.tiebreaker_data.time || "");
      }

      loadedRef.current = true;
    }

    loadEvent();
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;

    async function saveEvent() {
      const eventData = {
        eventName,
        eventDate,
        eventVenue,
        eventStartTime,
        eventDateTime,
        entryFee,
        picksOpen,
        eventStatus,
        firstPlacePercent,
        secondPlacePercent,
        thirdPlacePercent,
        fights,
      };

      const { error } = await supabase.from("events").upsert({
        id: 1,
        event_data: eventData,
        results_data: results,
        tiebreaker_data: {
          round: tieBreakerRound,
          time: tieBreakerTime,
        },
        updated_at: new Date().toISOString(),
      });

      if (error) {
        console.error("Supabase save error:", error);
      } else {
        console.log("Saved event/results to Supabase");
      }
    }

    saveEvent();
  }, [
    eventName,
    eventDate,
    eventVenue,
    eventStartTime,
    eventDateTime,
    entryFee,
    picksOpen,
    eventStatus,
    firstPlacePercent,
    secondPlacePercent,
    thirdPlacePercent,
    fights,
    results,
    tieBreakerRound,
    tieBreakerTime,
  ]);

  useEffect(() => {
    if (!loadedRef.current) return;

    const fixedResults = fights.map((_, index) => {
      return (
        results[index] || {
          winner: "",
          method: "",
          round: "",
        }
      );
    });

    setResults(fixedResults);
  }, [fights.length]);

  function setStatus(status: EventStatus) {
    setEventStatus(status);

    if (status === "open") {
      setPicksOpen(true);
    }

    if (status === "locked" || status === "complete") {
      setPicksOpen(false);
    }
  }

  function addFight() {
    if (fights.length >= 20) {
      alert("You can only add up to 20 fights.");
      return;
    }

    setFights([
      ...fights,
      {
        fighterA: "",
        fighterB: "",
        weightClass: "",
        rounds: "3",
      },
    ]);
  }

  function updateFight(index: number, field: keyof Fight, value: string) {
    const updated = [...fights];

    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    setFights(updated);
  }

  function removeFight(index: number) {
    const confirmRemove = confirm(`Remove Fight ${index + 1}?`);

    if (!confirmRemove) return;

    setFights(fights.filter((_, fightIndex) => fightIndex !== index));
    setResults(results.filter((_, resultIndex) => resultIndex !== index));
  }

  function updateResult(index: number, field: keyof Result, value: string) {
    if (eventStatus === "complete") {
      alert("This event is complete. Change the status if you need to edit results.");
      return;
    }

    const updated = [...results];

    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    setResults(updated);
  }

  function clearEvent() {
    const confirmClear = confirm(
      "Are you sure? This will archive this event, then clear fights, picks, results, and leaderboard?"
    );

    if (!confirmClear) return;

    const existingArchive = JSON.parse(
      localStorage.getItem(ARCHIVE_KEY) || "[]"
    );

    const archivedEvent = {
      eventName,
      eventDate,
      eventVenue,
      eventStartTime,
      eventDateTime,
      entryFee,
      eventStatus,
      firstPlacePercent,
      secondPlacePercent,
      thirdPlacePercent,
      fights,
      picks: JSON.parse(localStorage.getItem(PICKS_KEY) || "[]"),
      results,
      tiebreaker: {
        round: tieBreakerRound,
        time: tieBreakerTime,
      },
      archivedAt: new Date().toISOString(),
    };

    existingArchive.unshift(archivedEvent);
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(existingArchive));

    setEventName("Cage Of Honor 97");
    setEventDate("Saturday, July 25");
    setEventVenue("AC Brase Arena");
    setEventStartTime("7:00 PM");
    setEventDateTime("2026-07-25T19:00");
    setEntryFee("5");
    setPicksOpen(true);
    setEventStatus("open");
    setFirstPlacePercent("70");
    setSecondPlacePercent("20");
    setThirdPlacePercent("10");
    setFights([]);
    setResults([]);
    setTieBreakerRound("");
    setTieBreakerTime("");

    localStorage.removeItem(PICKS_KEY);
    localStorage.removeItem(RESULTS_KEY);
    localStorage.removeItem(TIEBREAKER_KEY);

    alert("Event archived and cleared.");
  }

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-[#050b14] text-white">
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-[#07111f] p-4">
          <div className="w-full rounded-2xl border border-blue-900 bg-[#0b1d35] p-6">
            <h1 className="text-2xl font-black">Admin Login</h1>

            <input
              type="password"
              inputMode="numeric"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-4 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3"
            />

            <button
              type="button"
              onClick={() => {
                if (password.trim() === ADMIN_PASSWORD) {
                  localStorage.setItem(AUTH_KEY, Date.now().toString());
                  setAuthenticated(true);
                } else {
                  alert("Incorrect password");
                }
              }}
              className="mt-4 w-full rounded-xl bg-blue-600 p-3 font-black text-white"
            >
              Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f]">
        <header className="border-b border-blue-900/50 bg-[#081a33] p-4">
          <p className="text-xs font-black uppercase tracking-widest text-blue-400">
            Admin Panel
          </p>

          <div className="mt-1 flex items-center justify-between gap-3">
            <h1 className="text-2xl font-black">Manage Event</h1>

            <span
              className={`shrink-0 rounded px-3 py-1 text-xs font-black ${
                eventStatus === "open"
                  ? "bg-green-500 text-black"
                  : eventStatus === "locked"
                    ? "bg-red-600 text-white"
                    : "bg-blue-600 text-white"
              }`}
            >
              {eventStatus === "open"
                ? "OPEN"
                : eventStatus === "locked"
                  ? "LOCKED"
                  : "COMPLETE"}
            </span>
          </div>
        </header>

        <section className="space-y-4 p-4 pb-40">
          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-4">
            <h2 className="mb-4 text-xl font-black">Pool Settings</h2>

            <label className="mb-2 block text-sm font-bold text-slate-300">
              Event Name
            </label>
            <input
              className="mb-3 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="Cage Of Honor 97"
            />

            <label className="mb-2 block text-sm font-bold text-slate-300">
              Event Date
            </label>
            <input
              className="mb-3 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              placeholder="Saturday, July 25"
            />

            <label className="mb-2 block text-sm font-bold text-slate-300">
              Venue
            </label>
            <input
              className="mb-3 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={eventVenue}
              onChange={(e) => setEventVenue(e.target.value)}
              placeholder="AC Brase Arena"
            />

            <label className="mb-2 block text-sm font-bold text-slate-300">
              First Fight Time
            </label>
            <input
              className="mb-3 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={eventStartTime}
              onChange={(e) => setEventStartTime(e.target.value)}
              placeholder="7:00 PM"
            />

            <label className="mb-2 block text-sm font-bold text-slate-300">
              Countdown Date & Time
            </label>
            <input
              type="datetime-local"
              className="mb-3 w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={eventDateTime}
              onChange={(e) => setEventDateTime(e.target.value)}
            />

            <label className="mb-2 block text-sm font-bold text-slate-300">
              Entry Fee
            </label>
            <input
              className="w-full rounded-xl border border-blue-900 bg-[#07111f] p-3 text-white"
              value={entryFee}
              onChange={(e) => setEntryFee(e.target.value)}
              type="number"
              placeholder="5"
            />

            <div className="mt-4 rounded-xl border border-blue-900/60 bg-[#07111f] p-3">
              <h3 className="mb-3 font-black">Payout Split</h3>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    1st %
                  </label>
                  <input
                    type="number"
                    value={firstPlacePercent}
                    onChange={(e) => setFirstPlacePercent(e.target.value)}
                    className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    2nd %
                  </label>
                  <input
                    type="number"
                    value={secondPlacePercent}
                    onChange={(e) => setSecondPlacePercent(e.target.value)}
                    className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    3rd %
                  </label>
                  <input
                    type="number"
                    value={thirdPlacePercent}
                    onChange={(e) => setThirdPlacePercent(e.target.value)}
                    className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                  />
                </div>
              </div>

              <p className="mt-2 text-xs text-slate-400">
                Recommended total: 100%
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-blue-900/60 bg-[#07111f] p-3">
              <p className="mb-3 font-black">Event Status</p>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus("open")}
                  className={`rounded-xl p-3 font-black ${
                    eventStatus === "open"
                      ? "bg-green-500 text-black"
                      : "bg-[#0b1d35] text-slate-300"
                  }`}
                >
                  Open
                </button>

                <button
                  type="button"
                  onClick={() => setStatus("locked")}
                  className={`rounded-xl p-3 font-black ${
                    eventStatus === "locked"
                      ? "bg-red-600 text-white"
                      : "bg-[#0b1d35] text-slate-300"
                  }`}
                >
                  Locked
                </button>

                <button
                  type="button"
                  onClick={() => setStatus("complete")}
                  className={`rounded-xl p-3 font-black ${
                    eventStatus === "complete"
                      ? "bg-blue-600 text-white"
                      : "bg-[#0b1d35] text-slate-300"
                  }`}
                >
                  Complete
                </button>
              </div>

              <p className="mt-3 text-sm text-slate-400">
                {eventStatus === "open"
                  ? "Players can submit or update picks."
                  : eventStatus === "locked"
                    ? "Picks are locked. Enter results now."
                    : "Event is complete. Results are frozen."}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-blue-900/60 bg-[#0b1d35] p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-black">Fight Card</h2>
              <span className="text-sm font-bold text-slate-400">
                {fights.length}/20
              </span>
            </div>

            <div className="space-y-3">
              {fights.length === 0 && (
                <div className="rounded-xl border border-blue-900/60 bg-[#07111f] p-4 text-center text-slate-400">
                  No fights added yet.
                </div>
              )}

              {fights.map((fight, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-blue-900/60 bg-[#07111f] p-3"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-black">Fight {index + 1}</p>

                    <button
                      type="button"
                      onClick={() => removeFight(index)}
                      className="text-sm font-bold text-red-400"
                    >
                      Remove
                    </button>
                  </div>

                  <input
                    className="mb-2 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                    placeholder="Fighter 1"
                    value={fight.fighterA}
                    onChange={(e) =>
                      updateFight(index, "fighterA", e.target.value)
                    }
                  />

                  <input
                    className="mb-2 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                    placeholder="Fighter 2"
                    value={fight.fighterB}
                    onChange={(e) =>
                      updateFight(index, "fighterB", e.target.value)
                    }
                  />

                  <input
                    className="mb-2 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                    placeholder="Weight Class"
                    value={fight.weightClass}
                    onChange={(e) =>
                      updateFight(index, "weightClass", e.target.value)
                    }
                  />

                  <select
                    className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white"
                    value={fight.rounds}
                    onChange={(e) =>
                      updateFight(index, "rounds", e.target.value)
                    }
                  >
                    <option value="3">3 Rounds</option>
                    <option value="5">5 Rounds</option>
                  </select>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addFight}
              className="mt-4 w-full rounded-xl bg-blue-600 p-4 font-black text-white"
            >
              + Add Fight
            </button>
          </div>

          <div className="rounded-xl border border-green-900 bg-[#0b1d35] p-4">
            <h2 className="mb-4 text-xl font-black text-green-400">
              Fight Results
            </h2>

            <div className="mb-5 rounded-xl border border-green-900 bg-[#07111f] p-3">
              <h3 className="mb-3 font-black text-green-400">
                Main Event Tiebreaker Result
              </h3>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Round
              </label>
              <select
                disabled={eventStatus === "complete"}
                className="mb-3 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white disabled:opacity-50"
                value={tieBreakerRound}
                onChange={(e) => setTieBreakerRound(e.target.value)}
              >
                <option value="">Select Round</option>
                <option value="1">Round 1</option>
                <option value="2">Round 2</option>
                <option value="3">Round 3</option>
                <option value="4">Round 4</option>
                <option value="5">Round 5</option>
              </select>

              <label className="mb-1 block text-sm font-bold text-slate-300">
                Time Remaining
              </label>
              <input
                disabled={eventStatus === "complete"}
                className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white disabled:opacity-50"
                placeholder=""
                value={tieBreakerTime}
                onChange={(e) => setTieBreakerTime(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              {fights.length === 0 && (
                <div className="rounded-xl border border-blue-900/60 bg-[#07111f] p-4 text-center text-slate-400">
                  Add fights before entering results.
                </div>
              )}

              {fights.map((fight, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-blue-900/60 bg-[#07111f] p-3"
                >
                  <p className="mb-3 font-black">
                    Fight {index + 1}: {fight.fighterA || "Fighter 1"} vs{" "}
                    {fight.fighterB || "Fighter 2"}
                  </p>

                  <label className="mb-1 block text-sm font-bold text-slate-300">
                    Winner
                  </label>
                  <select
                    disabled={eventStatus === "complete"}
                    className="mb-3 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white disabled:opacity-50"
                    value={results[index]?.winner || ""}
                    onChange={(e) =>
                      updateResult(index, "winner", e.target.value)
                    }
                  >
                    <option value="">No result yet</option>
                    <option value={fight.fighterA}>{fight.fighterA}</option>
                    <option value={fight.fighterB}>{fight.fighterB}</option>
                  </select>

                  <label className="mb-1 block text-sm font-bold text-slate-300">
                    Method
                  </label>
                  <select
                    disabled={eventStatus === "complete"}
                    className="mb-3 w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white disabled:opacity-50"
                    value={results[index]?.method || ""}
                    onChange={(e) =>
                      updateResult(index, "method", e.target.value)
                    }
                  >
                    <option value="">No result yet</option>
                    <option value="K.O/T.K.O">K.O/T.K.O</option>
                    <option value="Submission">Submission</option>
                    <option value="Decision">Decision</option>
                  </select>

                  <label className="mb-1 block text-sm font-bold text-slate-300">
                    Round
                  </label>
                  <select
                    disabled={eventStatus === "complete"}
                    className="w-full rounded-xl border border-blue-900 bg-[#0b1d35] p-3 text-white disabled:opacity-50"
                    value={results[index]?.round || ""}
                    onChange={(e) =>
                      updateResult(index, "round", e.target.value)
                    }
                  >
                    <option value="">No result yet</option>
                    <option value="1">Round 1</option>
                    <option value="2">Round 2</option>
                    <option value="3">Round 3</option>
                    <option value="4">Round 4</option>
                    <option value="5">Round 5</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={clearEvent}
            className="w-full rounded-xl bg-red-600 p-4 font-black text-white"
          >
            Archive & Clear Event
          </button>

          <a
            href="/"
            className="block rounded-xl border border-blue-900 p-4 text-center font-bold text-blue-400"
          >
            Back to App
          </a>
        </section>

        <BottomNav active="home" />
      </div>
    </main>
  );
}