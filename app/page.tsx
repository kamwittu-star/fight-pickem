"use client";

import { useEffect, useState } from "react";
import BottomNav from "./components/BottomNav";
import { supabase } from "./lib/supabase";

export default function HomePage() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;

      setLoggedIn(!!user);
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkUser();
    });

    window.addEventListener("focus", checkUser);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("focus", checkUser);
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
        <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center shadow-2xl shadow-black/40">
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[#d6a84f]/50 bg-black shadow-xl shadow-yellow-950/30">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#d6a84f] text-4xl font-black tracking-tighter text-black">
              PH
            </div>
          </div>

          <h1 className="mt-6 text-5xl font-black leading-none tracking-tight">
            Pick’em Hub
          </h1>

          <p className="mt-3 text-sm font-bold leading-6 text-zinc-400">
            Create events, join groups, make picks, and compete with your crew.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <a
            href="/admin/mma?new=1"
            className="block rounded-2xl bg-[#d6a84f] p-5 text-center text-xl font-black text-black shadow-lg shadow-yellow-950/30 active:scale-[0.98]"
          >
            Create Event
            <span className="mt-1 block text-sm font-black opacity-70">
              Set up a new pick’em
            </span>
          </a>

          <a
            href="/join"
            className="block w-full rounded-2xl border border-[#d6a84f]/30 bg-[#151515] p-5 text-center text-xl font-black text-[#d6a84f] active:scale-[0.98]"
          >
            Join Event
            <span className="mt-1 block text-sm font-black text-zinc-500">
              Enter an event or group code
            </span>
          </a>

          {!loggedIn && (
            <a
              href="/login"
              className="block rounded-2xl border border-white/10 bg-[#151515] p-5 active:scale-[0.98]"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xl font-black">Log In / Create Account</p>

                  <p className="mt-1 text-sm font-bold text-zinc-500">
                    Save your events and manage your profile
                  </p>
                </div>

                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-2xl font-black text-[#d6a84f]">
                  ›
                </span>
              </div>
            </a>
          )}

          <a
            href="/mma"
            className="block rounded-2xl border border-white/10 bg-[#151515] p-5 active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xl font-black">MMA Pick’em</p>
                <p className="mt-1 text-sm font-bold text-zinc-500">
                  Search fight cards and make picks
                </p>
              </div>

              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-2xl font-black text-[#d6a84f]">
                ›
              </span>
            </div>
          </a>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Pick’em Types
          </p>

          <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
            MMA is live now. Football, basketball, baseball, and local events
            can be added later without changing the main app.
          </p>
        </section>

        <BottomNav active="home" />
      </div>
    </main>
  );
}