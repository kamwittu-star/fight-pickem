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

type Pick = {
  winner: string;
  method: string;
  round: string;
};

type Entry = {
  playerName: string;
  picks: Pick[];
  tieBreakerRound?: string;
  tieBreakerTime?: string;
  submittedAt?: string;
};

export default function EntriesPage() {
  const [eventName, setEventName] = useState("MMA Pick’em");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [fights, setFights] = useState<Fight[]>([]);
  const [picksOpen, setPicksOpen] = useState(true);
  const [openEntry, setOpenEntry] = useState<number | null>(null);

  useEffect(() => {
    async function loadData() {
      const activeEventId = getActiveEventId();

      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("event_data")
        .eq("id", activeEventId)
        .maybeSingle();

      if (eventError) {
        console.warn("Supabase event load warning:", eventError);
      }

      if (eventData?.event_data) {
        const event = eventData.event_data;

        setEventName(event.eventName || "MMA Pick’em");
        setPicksOpen(event.picksOpen ?? true);
        setFights(event.fights || []);
      }

      const { data: picksData, error: picksError } = await supabase
        .from("picks")
        .select("pick_data, created_at")
        .eq("event_id", activeEventId)
        .order("created_at", { ascending: true });

      if (picksError) {
        console.warn("Supabase entries load warning:", picksError);
        return;
      }

      const loadedEntries =
        picksData?.map((row: any) => ({
          playerName: row.pick_data?.playerName || "Unknown Player",
          picks: row.pick_data?.picks || [],
          tieBreakerRound: row.pick_data?.tieBreakerRound || "",
          tieBreakerTime: row.pick_data?.tieBreakerTime || "",
          submittedAt:
            row.pick_data?.submittedAt ||
            row.pick_data?.created_at ||
            row.created_at,
        })) || [];

      setEntries(loadedEntries);
    }

    loadData();

    window.addEventListener("focus", loadData);
    const refresh = setInterval(loadData, 5000);

    return () => {
      window.removeEventListener("focus", loadData);
      clearInterval(refresh);
    };
  }, []);

  function toggleEntry(index: number) {
    setOpenEntry(openEntry === index ? null : index);
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 shadow-2xl shadow-black/40">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
            Pick Reveal
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            Who Picked What
          </h1>

          <p className="mt-2 text-sm font-bold text-zinc-500">{eventName}</p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-black/60 p-4 text-center">
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
                Players
              </p>
              <p className="mt-1 text-3xl font-black text-[#d6a84f]">
                {entries.length}
              </p>
            </div>

            <div className="rounded-2xl bg-black/60 p-4 text-center">
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
                Status
              </p>
              <p
                className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-black ${
                  picksOpen ? "bg-green-400 text-black" : "bg-red-600 text-white"
                }`}
              >
                {picksOpen ? "OPEN" : "LOCKED"}
              </p>
            </div>
          </div>
        </header>

        {picksOpen ? (
          <section className="mt-5 rounded-3xl border border-[#d6a84f]/30 bg-[#151515] p-6 text-center shadow-xl shadow-black/30">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-3xl font-black text-[#d6a84f]">
              ?
            </div>

            <h2 className="mt-4 text-2xl font-black">Picks Are Hidden</h2>

            <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
              Picks are still open. Player picks will be visible after the admin
              locks the event.
            </p>

            <a
              href="/submissions"
              className="mt-5 block rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
            >
              View Who Submitted
            </a>
          </section>
        ) : (
          <section className="mt-5 space-y-3">
            {entries.length === 0 && (
              <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center shadow-xl shadow-black/30">
                <p className="text-lg font-black">No picks submitted yet</p>

                <p className="mt-2 text-sm font-bold text-zinc-500">
                  Once players submit picks, they will show up here.
                </p>
              </div>
            )}

            {entries.map((entry, index) => (
              <EntryDropdown
                key={`${entry.playerName}-${index}`}
                entry={entry}
                fights={fights}
                index={index}
                isOpen={openEntry === index}
                onToggle={() => toggleEntry(index)}
              />
            ))}
          </section>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href="/fight-card"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f] active:scale-[0.98]"
          >
            View Card
          </a>

          <a
            href="/leaderboard"
            className="rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
          >
            Leaderboard
          </a>
        </div>

        <BottomNav active="picks" />
      </div>
    </main>
  );
}

function EntryDropdown({
  entry,
  fights,
  index,
  isOpen,
  onToggle,
}: {
  entry: Entry;
  fights: Fight[];
  index: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#151515] shadow-xl shadow-black/30">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 bg-black/40 px-5 py-5 text-left active:bg-black/70"
      >
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Player {index + 1}
          </p>

          <h2 className="mt-1 text-2xl font-black">{entry.playerName}</h2>

          <p className="mt-1 text-xs font-bold text-zinc-500">
            {entry.picks.length} pick{entry.picks.length === 1 ? "" : "s"}{" "}
            submitted
          </p>
        </div>

        <span
          className={`text-3xl font-black text-[#d6a84f] transition ${
            isOpen ? "rotate-90" : ""
          }`}
        >
          ›
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-white/10 p-4">
          <p className="mb-4 text-xs font-bold text-zinc-500">
            Submitted{" "}
            {entry.submittedAt
              ? new Date(entry.submittedAt).toLocaleString()
              : "-"}
          </p>

          <div className="space-y-3">
            {entry.picks.map((pick, fightIndex) => {
              const fight = fights[fightIndex];

              return (
                <div
                  key={fightIndex}
                  className="rounded-2xl border border-white/10 bg-black/50 p-4"
                >
                  <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
                    Fight {fightIndex + 1}
                  </p>

                  <p className="mt-1 text-sm font-bold text-zinc-500">
                    {fight
                      ? `${fight.fighterA || "Fighter 1"} vs ${
                          fight.fighterB || "Fighter 2"
                        }`
                      : "Fight matchup"}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <PickStat label="Winner" value={pick.winner || "-"} />
                    <PickStat label="Method" value={pick.method || "-"} />
                    <PickStat label="Round" value={pick.round || "-"} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-[#d6a84f]/20 bg-black/60 p-4">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
              Tiebreaker
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <PickStat label="Round" value={entry.tieBreakerRound || "-"} />
              <PickStat label="Time" value={entry.tieBreakerTime || "-"} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#151515] p-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-black text-white">{value}</p>
    </div>
  );
}