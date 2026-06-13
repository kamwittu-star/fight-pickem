"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "../components/BottomNav";
import { supabase } from "../lib/supabase";

function makeUsername(email: string, userId: string) {
  const emailName = email.split("@")[0] || "user";
  const cleanName = emailName
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);

  const shortId = userId.replace(/-/g, "").slice(0, 6);

  return `${cleanName || "user"}_${shortId}`;
}

export default function LoginPage() {
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [currentEmail, setCurrentEmail] = useState("");
  const [currentDisplayName, setCurrentDisplayName] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) return;

      setCurrentEmail(data.user.email || "");

      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", data.user.id)
        .maybeSingle();

      setCurrentDisplayName(profileData?.display_name || "");
    }

    checkUser();
  }, []);

  async function createAccount() {
    setMessage("");

    const cleanDisplayName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanDisplayName) {
      setMessage("Enter your display name.");
      return;
    }

    if (!cleanEmail || !password) {
      setMessage("Enter an email and password.");
      return;
    }

    if (password.length < 6) {
      setMessage("Password needs to be at least 6 characters.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          display_name: cleanDisplayName,
        },
      },
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    const user = data.user;

    if (!user) {
      setLoading(false);
      setMessage("Account created. Check your email to finish signing in.");
      return;
    }

    const username = makeUsername(cleanEmail, user.id);

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        username,
        display_name: cleanDisplayName,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "id",
      }
    );

    setLoading(false);

    if (profileError) {
      console.error("Profile create error:", profileError);
      setMessage(
        "Account created, but there was a problem saving the profile."
      );
      return;
    }

    setCurrentEmail(user.email || cleanEmail);
    setCurrentDisplayName(cleanDisplayName);

    setMessage("Account created. You are logged in.");
    router.push("/profile");
  }

  async function logIn() {
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setMessage("Enter your email and password.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    const user = data.user;

    if (user?.email) {
      setCurrentEmail(user.email);

      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      setCurrentDisplayName(profileData?.display_name || "");
    }

    setLoading(false);
    setMessage("Logged in.");
    router.push("/profile");
  }

  async function logOut() {
    setLoading(true);

    await supabase.auth.signOut();

    setLoading(false);
    setCurrentEmail("");
    setCurrentDisplayName("");
    setEmail("");
    setPassword("");
    setDisplayName("");
    setMessage("Logged out.");
  }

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
            Account
          </p>

          <h1 className="mt-3 text-4xl font-black leading-none tracking-tight">
            Log In
          </h1>

          <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
            Create an account with a display name, email, and password.
          </p>
        </section>

        {currentEmail && (
          <section className="mt-5 rounded-3xl border border-green-500/30 bg-green-500/10 p-5">
            <p className="text-sm font-black text-green-300">
              Logged in as:
            </p>

            <p className="mt-1 break-words text-xl font-black text-white">
              {currentDisplayName || currentEmail}
            </p>

            <p className="mt-1 break-words text-sm font-bold text-zinc-400">
              {currentEmail}
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={logOut}
              className="mt-4 w-full rounded-2xl border border-red-500/30 p-4 font-black text-red-300 active:scale-[0.98] disabled:opacity-50"
            >
              Log Out
            </button>
          </section>
        )}

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-xl shadow-black/30">
          <label className="mb-2 block text-sm font-black text-zinc-400">
            Display Name
          </label>

          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Example: Kameron"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <p className="mt-2 text-xs font-bold leading-5 text-zinc-600">
            This is used when you create an account. You can change it later on
            your profile.
          </p>

          <label className="mb-2 mt-5 block text-sm font-black text-zinc-400">
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          <label className="mb-2 mt-5 block text-sm font-black text-zinc-400">
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
          />

          {message && (
            <div className="mt-4 rounded-2xl border border-[#d6a84f]/30 bg-black/50 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
              {message}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={logIn}
            className="mt-5 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? "Please wait..." : "Log In"}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={createAccount}
            className="mt-3 w-full rounded-2xl border border-[#d6a84f]/30 p-5 text-lg font-black text-[#d6a84f] active:scale-[0.98] disabled:opacity-50"
          >
            Create Account
          </button>
        </section>

        <a
          href="/profile"
          className="mt-5 block rounded-2xl border border-white/10 p-4 text-center font-black text-zinc-400 active:scale-[0.98]"
        >
          Back to Profile
        </a>

        <BottomNav active="profile" />
      </div>
    </main>
  );
}