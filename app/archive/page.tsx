"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";

const ARCHIVE_KEY = "fight-pickem-archive";

export default function ArchivePage() {
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(ARCHIVE_KEY);
    setEvents(saved ? JSON.parse(saved) : []);
  }, []);

  return (
    <main className="min-h-screen bg-[#050b14] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#07111f] p-4 pb-24">
        <h1 className="text-3xl font-black">Past Events</h1>

        <div className="mt-5 space-y-3">
          {events.length === 0 && (
            <div className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4">
              No archived events yet.
            </div>
          )}

          {events.map((event, index) => (
            <div
              key={index}
              className="rounded-xl border border-blue-900 bg-[#0b1d35] p-4"
            >
              <p className="text-xl font-black">
                {event.eventName}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                {new Date(event.archivedAt).toLocaleString()}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-slate-400">Entry</p>
                  <p className="font-black">
                    ${event.entryFee}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Fights</p>
                  <p className="font-black">
                    {event.fights?.length || 0}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Entries</p>
                  <p className="font-black">
                    {event.picks?.length || 0}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <BottomNav active="leaderboard" />
      </div>
    </main>
  );
}