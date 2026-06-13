"use client";

import { useEffect, useState } from "react";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");

  const [eventCount, setEventCount] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      setMessage("");

      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      if (!user) {
        setUserId("");
        setEmail("");
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setEmail(user.email || "");

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("username, display_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        console.warn("Profile load warning:", profileError);
      }

      if (profileData) {
        setUsername(profileData.username || "");
        setDisplayName(profileData.display_name || "");
      } else {
        const emailName = (user.email || "").split("@")[0] || "";
        setUsername(emailName);
        setDisplayName(emailName);
      }

      const { count, error: eventError } = await supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("created_by", user.id);

      if (eventError) {
        console.warn("Profile event count warning:", eventError);
      }

      setEventCount(count || 0);
      setLoading(false);
    }

    loadProfile();

    window.addEventListener("focus", loadProfile);

    return () => {
      window.removeEventListener("focus", loadProfile);
    };
  }, []);

  async function saveProfile() {
    setMessage("");

    if (!userId) {
      setMessage("You need to log in first.");
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    if (!cleanUsername) {
      setMessage("Enter a username.");
      return;
    }

    if (!cleanDisplayName) {
      setMessage("Enter a display name.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("profiles").upsert(
      {
        id: userId,
        username: cleanUsername,
        display_name: cleanDisplayName,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "id",
      }
    );

    setSaving(false);

    if (error) {
      console.error("Profile save error:", error);
      setMessage(error.message);
      return;
    }

    setUsername(cleanUsername);
    setDisplayName(cleanDisplayName);
    setMessage("Profile saved.");
  }

  async function logOut() {
    setMessage("");

    await supabase.auth.signOut();

    setUserId("");
    setEmail("");
    setUsername("");
    setDisplayName("");
    setEventCount(0);

    setMessage("Logged out.");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-6 text-center">
            <p className="font-black text-zinc-400">Loading profile...</p>
          </div>

          <BottomNav active="profile" />
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center shadow-2xl shadow-black/40">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] border border-[#d6a84f]/50 bg-black shadow-xl shadow-yellow-950/30">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#d6a84f] text-3xl font-black tracking-tighter text-black">
                PH
              </div>
            </div>

            <p className="mt-6 text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Profile
            </p>

            <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
              Log In
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              Log in or create an account to save your events and profile.
            </p>

            <a
              href="/login"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black active:scale-[0.98]"
            >
              Log In / Create Account
            </a>
          </section>

          {message && (
            <div className="mt-5 rounded-2xl border border-[#d6a84f]/30 bg-black/60 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
              {message}
            </div>
          )}

          <BottomNav active="profile" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-5">
        <header className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-5 text-center shadow-2xl shadow-black/40">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] border border-[#d6a84f]/50 bg-black shadow-xl shadow-yellow-950/30">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#d6a84f] text-3xl font-black text-black">
              {displayName ? displayName.charAt(0).toUpperCase() : "P"}
            </div>
          </div>

          <p className="mt-6 text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
            Profile
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            {displayName || "Your Profile"}
          </h1>

          <p className="mt-2 break-words text-sm font-bold text-zinc-500">
            {email}
          </p>
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-[#d6a84f]/30 bg-black/60 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
            {message}
          </div>
        )}

        <section className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-3xl border border-white/10 bg-[#151515] p-5 text-center shadow-xl shadow-black/30">
            <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
              Events Created
            </p>

            <p className="mt-2 text-4xl font-black text-[#d6a84f]">
              {eventCount}
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#151515] p-5 text-center shadow-xl shadow-black/30">
            <p className="text-xs font-black uppercase tracking-widest text-zinc-500">
              Account
            </p>

            <p className="mt-3 rounded-full bg-green-400 px-3 py-1 text-xs font-black text-black">
              ACTIVE
            </p>
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Edit Profile
          </p>

          <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
            Display Name
          </label>

          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Example: Kameron"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
            Username
          </label>

          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Example: kamwittu"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <button
            type="button"
            disabled={saving}
            onClick={saveProfile}
            className="mt-5 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Account
          </p>

          <button
            type="button"
            onClick={logOut}
            className="mt-5 w-full rounded-2xl border border-red-500/40 p-5 text-lg font-black text-red-300 active:scale-[0.98]"
          >
            Log Out
          </button>
        </section>

        <BottomNav active="profile" />
      </div>
    </main>
  );
}