"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";
import { getActiveEventId } from "../lib/activeEvents";

type Submission = {
  submissionId: number;
  playerName: string;
  submittedAt: string;
  submittedByAdmin: boolean;
};

export default function SubmissionsPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [eventName, setEventName] = useState("Who Submitted");
  const [eventCode, setEventCode] = useState("");
  const [picksOpen, setPicksOpen] = useState(true);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadPage();

    function handleFocus() {
      loadPage(false);
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  async function loadPage(showLoading = true) {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setMessage("");

    const activeEventId = getActiveEventId();

    const { data: eventRow, error: eventError } = await supabase
      .from("events")
      .select("event_data")
      .eq("id", activeEventId)
      .maybeSingle();

    if (eventError) {
      console.error("Event load error:", eventError);
      setMessage(eventError.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (!eventRow) {
      setMessage("Could not find the selected event.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const event = eventRow.event_data || {};

    setEventName(event.eventName || "Who Submitted");
    setEventCode(event.eventCode || "");
    setPicksOpen(event.picksOpen ?? true);

    const { data: submissionRows, error: submissionsError } =
      await supabase.rpc("get_event_submissions", {
        p_event_id: activeEventId,
      });

    if (submissionsError) {
      console.error("Submission list error:", submissionsError);
      setMessage(submissionsError.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const loadedSubmissions: Submission[] =
      submissionRows?.map((row: any) => ({
        submissionId: Number(row.submission_id),
        playerName: row.player_name || "Unknown Player",
        submittedAt: row.submitted_at || "",
        submittedByAdmin: row.submitted_by_admin === true,
      })) || [];

    setSubmissions(loadedSubmissions);
    setLoading(false);
    setRefreshing(false);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">
              Loading submissions...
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
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                Submissions
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
                Who Submitted
              </h1>

              <p className="mt-2 break-words text-lg font-black text-white">
                {eventName}
              </p>

              {eventCode && (
                <p className="mt-1 text-sm font-black text-[#d6a84f]">
                  Code: {eventCode}
                </p>
              )}
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${
                picksOpen
                  ? "bg-green-400 text-black"
                  : "bg-red-600 text-white"
              }`}
            >
              {picksOpen ? "OPEN" : "LOCKED"}
            </span>
          </div>

          <div className="mt-5 rounded-2xl bg-black/60 p-4 text-center">
            <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
              Total Submitted
            </p>

            <p className="mt-2 text-5xl font-black text-[#d6a84f]">
              {submissions.length}
            </p>
          </div>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold leading-6 text-red-300">
            {message}
          </div>
        )}

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                Player List
              </p>

              <h2 className="mt-2 whitespace-nowrap text-xl font-black">
                Submitted Players
              </h2>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadPage(false)}
              className="w-24 shrink-0 rounded-2xl border border-white/10 px-3 py-3 text-sm font-black text-zinc-400 active:scale-[0.98] disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {picksOpen ? (
            <div className="mt-5 rounded-2xl border border-green-500/20 bg-green-500/10 p-4">
              <p className="text-sm font-black text-green-300">
                Picks are still open
              </p>

              <p className="mt-1 text-xs font-bold leading-5 text-zinc-500">
                This page only shows who submitted. Their actual selections
                remain hidden.
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-[#d6a84f]/20 bg-[#d6a84f]/10 p-4">
              <p className="text-sm font-black text-[#d6a84f]">
                Picks are locked
              </p>

              <p className="mt-1 text-xs font-bold leading-5 text-zinc-500">
                Submitted picks can now be viewed on the Who Picked What page.
              </p>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {submissions.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/50 p-6 text-center">
                <p className="text-lg font-black">No submissions yet</p>

                <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
                  Submitted players will appear here after you refresh the page.
                </p>
              </div>
            )}

            {submissions.map((submission, index) => (
              <div
                key={submission.submissionId}
                className="rounded-2xl border border-white/10 bg-black/50 p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d6a84f] text-lg font-black text-black">
                    {index + 1}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xl font-black">
                      {submission.playerName}
                    </p>

                    <p className="mt-1 text-xs font-bold text-zinc-500">
                      {submission.submittedByAdmin
                        ? "Submitted by an admin"
                        : "Submitted through player account"}
                    </p>

                    <p className="mt-1 text-xs font-bold text-zinc-600">
                      {formatSubmittedAt(submission.submittedAt)}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-green-400 px-3 py-1 text-xs font-black text-black">
                    DONE
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/fight-card"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Fight Card
          </a>

          <a
            href="/picks"
            className="rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            Make Picks
          </a>
        </div>

        {!picksOpen && (
          <a
            href="/entries"
            className="mt-3 block rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-300 active:scale-[0.98]"
          >
            Who Picked What
          </a>
        )}

        <a
          href="/mma"
          className="mt-3 block rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-500 active:scale-[0.98]"
        >
          Back to Events
        </a>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function formatSubmittedAt(value: string) {
  if (!value) {
    return "Submission time unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Submission time unavailable";
  }

  return date.toLocaleString();
}