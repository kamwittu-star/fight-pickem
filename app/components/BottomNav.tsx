"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type BottomNavProps = {
  active: "home" | "picks" | "profile" | "results" | "admin";
};

type EventRow = {
  id: number;
  event_data: {
    sport?: string;
  } | null;
};

export default function BottomNav({ active }: BottomNavProps) {
  const [showAdmin, setShowAdmin] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    async function checkAdminAccess() {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      if (!user) {
        setShowAdmin(false);
        setShowResults(false);
        return;
      }

      const { data: ownedEvents, error: ownedError } = await supabase
        .from("events")
        .select("id, event_data")
        .eq("created_by", user.id);

      if (ownedError) {
        console.warn("Owned event check warning:", ownedError);
      }

      const { data: adminRows, error: adminError } = await supabase
        .from("event_admins")
        .select("event_id")
        .eq("user_id", user.id);

      if (adminError) {
        console.warn("Shared admin check warning:", adminError);
      }

      const sharedEventIds =
        adminRows
          ?.map((row) => Number(row.event_id))
          .filter((eventId) => !Number.isNaN(eventId)) || [];

      let sharedEvents: EventRow[] = [];

      if (sharedEventIds.length > 0) {
        const { data, error } = await supabase
          .from("events")
          .select("id, event_data")
          .in("id", sharedEventIds);

        if (error) {
          console.warn("Shared event check warning:", error);
        } else {
          sharedEvents = (data || []) as EventRow[];
        }
      }

      const eventMap = new Map<number, EventRow>();

      ((ownedEvents || []) as EventRow[]).forEach((event) => {
        eventMap.set(event.id, event);
      });

      sharedEvents.forEach((event) => {
        eventMap.set(event.id, event);
      });

      const accessibleEvents = Array.from(eventMap.values());

      const hasAnyEvent = accessibleEvents.length > 0;

      const hasMMAEvent = accessibleEvents.some((event) => {
        const sport = event.event_data?.sport || "mma";
        return sport === "mma";
      });

      setShowAdmin(hasAnyEvent);
      setShowResults(hasMMAEvent);
    }

    checkAdminAccess();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkAdminAccess();
    });

    window.addEventListener("focus", checkAdminAccess);
    window.addEventListener(
      "pickem-hub-admin-events-changed",
      checkAdminAccess
    );

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("focus", checkAdminAccess);
      window.removeEventListener(
        "pickem-hub-admin-events-changed",
        checkAdminAccess
      );
    };
  }, []);

  const links = [
    {
      href: "/",
      label: "Home",
      key: "home",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M3 11.5 12 4l9 7.5" />
          <path d="M5.5 10.5V20h13v-9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      ),
    },
    {
      href: "/mma",
      label: "Picks",
      key: "picks",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M5 12h14" />
          <path d="m14 7 5 5-5 5" />
          <path d="M5 7h5" />
          <path d="M5 17h5" />
        </svg>
      ),
    },
    {
      href: "/profile",
      label: "Profile",
      key: "profile",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </svg>
      ),
    },
    ...(showResults
      ? [
          {
            href: "/results",
            label: "Results",
            key: "results",
            icon: (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M7 3h10v18H7z" />
                <path d="M9.5 8h5" />
                <path d="M9.5 12h5" />
                <path d="M9.5 16h3" />
              </svg>
            ),
          },
        ]
      : []),
    ...(showAdmin
      ? [
          {
            href: "/admin",
            label: "Admin",
            key: "admin",
            icon: (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 9 19.36a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.63 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.64 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.63 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15 4.64a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.37 9 1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z" />
              </svg>
            ),
          },
        ]
      : []),
  ];

  const gridClass =
    links.length === 5
      ? "grid-cols-5"
      : links.length === 4
        ? "grid-cols-4"
        : "grid-cols-3";

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#d6a84f]/20 bg-[#0d0d0d]/95 backdrop-blur">
      <div className={`mx-auto grid max-w-md gap-1 px-2 py-2 ${gridClass}`}>
        {links.map((link) => (
          <a
            key={link.key}
            href={link.href}
            className={`flex flex-col items-center justify-center rounded-2xl py-2 transition-all duration-200 ${
              active === link.key
                ? "bg-[#d6a84f] text-black shadow-lg shadow-yellow-900/30"
                : "text-zinc-500 hover:bg-white/5 hover:text-[#d6a84f]"
            }`}
          >
            {link.icon}

            <span className="mt-1 text-[11px] font-black tracking-wide">
              {link.label}
            </span>
          </a>
        ))}
      </div>
    </nav>
  );
}