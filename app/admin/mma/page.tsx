"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

type EventAdmin = {
  admin_user_id: string;
  admin_email: string;
  admin_display_name: string;
  added_at: string;
};

type EventVisibility = "public" | "private";

function generateEventCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function emptyFight(): Fight {
  return {
    fighterA: "",
    fighterB: "",
    weightClass: "",
    rounds: "3",
  };
}

export default function AdminMMAPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newEventMode, setNewEventMode] = useState(false);

  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isOwner, setIsOwner] = useState(false);

  const [savedEventId, setSavedEventId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const [eventName, setEventName] = useState("");
  const [eventCode, setEventCode] = useState(() => generateEventCode());
  const [eventDate, setEventDate] = useState("");
  const [eventVenue, setEventVenue] = useState("");
  const [eventStartTime, setEventStartTime] = useState("");
  const [entryFee, setEntryFee] = useState("5");

  const [eventVisibility, setEventVisibility] =
    useState<EventVisibility>("public");

  const [eventStatus, setEventStatus] = useState("open");
  const [picksOpen, setPicksOpen] = useState(true);

  const [firstPlacePercent, setFirstPlacePercent] = useState("70");
  const [secondPlacePercent, setSecondPlacePercent] = useState("20");
  const [thirdPlacePercent, setThirdPlacePercent] = useState("10");

  const [totalFights, setTotalFights] = useState("1");
  const [fights, setFights] = useState<Fight[]>([emptyFight()]);

  const [adminEmail, setAdminEmail] = useState("");
  const [eventAdmins, setEventAdmins] = useState<EventAdmin[]>([]);
  const [addingAdmin, setAddingAdmin] = useState(false);

  useEffect(() => {
    async function startAdminPage() {
      setLoading(true);
      setMessage("");

      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      if (!user) {
        setUserId("");
        setUserEmail("");
        setIsOwner(false);
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email || "");

      const params = new URLSearchParams(window.location.search);
      const isNew = params.get("new") === "1";

      setNewEventMode(isNew);

      if (isNew) {
        resetBlankEvent();
        setIsOwner(true);
        setLoading(false);
        return;
      }

      const activeAdminEventId = getAdminActiveEventId();

      if (!activeAdminEventId) {
        setSavedEventId(null);
        setLoading(false);
        return;
      }

      await loadEvent(activeAdminEventId, user.id);
      setLoading(false);
    }

    startAdminPage();
  }, []);

  function resetBlankEvent() {
    setSavedEventId(null);
    setMessage("");
    setIsOwner(true);

    setAdminEmail("");
    setEventAdmins([]);

    setEventName("");
    setEventCode(generateEventCode());
    setEventDate("");
    setEventVenue("");
    setEventStartTime("");
    setEntryFee("5");
    setEventVisibility("public");

    setEventStatus("open");
    setPicksOpen(true);

    setFirstPlacePercent("70");
    setSecondPlacePercent("20");
    setThirdPlacePercent("10");

    setTotalFights("1");
    setFights([emptyFight()]);
  }

  async function loadEvent(eventId: number, currentUserId: string) {
    const { data, error } = await supabase
      .from("events")
      .select("id, event_data, created_by")
      .eq("id", eventId)
      .maybeSingle();

    if (error) {
      console.error("Event load error:", error);
      setMessage("There was a problem loading this event.");
      return;
    }

    if (!data) {
      setSavedEventId(null);
      setMessage("No event selected. Choose one from your admin event list.");
      return;
    }

    const event = data.event_data || {};

    const savedFights: Fight[] =
      Array.isArray(event.fights) && event.fights.length > 0
        ? event.fights
        : [emptyFight()];

    setSavedEventId(data.id);
    setIsOwner(data.created_by === currentUserId);

    setEventName(event.eventName || "");
    setEventCode(event.eventCode || generateEventCode());
    setEventDate(event.eventDate || "");
    setEventVenue(event.eventVenue || "");
    setEventStartTime(event.eventStartTime || "");
    setEntryFee(event.entryFee || "5");

    setEventVisibility(
      event.visibility === "private" ? "private" : "public"
    );

    setEventStatus(event.eventStatus || "open");
    setPicksOpen(event.picksOpen ?? true);

    setFirstPlacePercent(event.firstPlacePercent || "70");
    setSecondPlacePercent(event.secondPlacePercent || "20");
    setThirdPlacePercent(event.thirdPlacePercent || "10");

    setTotalFights(String(savedFights.length));
    setFights(savedFights);

    await loadEventAdmins(data.id);
  }

  async function loadEventAdmins(eventId: number) {
    const { data, error } = await supabase.rpc("get_event_admins", {
      p_event_id: eventId,
    });

    if (error) {
      console.warn("Event admins load warning:", error);
      setEventAdmins([]);
      return;
    }

    setEventAdmins((data || []) as EventAdmin[]);
  }

  async function addEventAdmin() {
    setMessage("");

    if (!savedEventId) {
      setMessage("Save the event before adding admins.");
      return;
    }

    if (!isOwner) {
      setMessage("Only the event owner can add admins.");
      return;
    }

    const cleanEmail = adminEmail.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage("Enter the admin's email address.");
      return;
    }

    setAddingAdmin(true);

    const { error } = await supabase.rpc("add_event_admin_by_email", {
      p_event_id: savedEventId,
      p_email: cleanEmail,
    });

    setAddingAdmin(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setAdminEmail("");
    setMessage(`${cleanEmail} added as an admin.`);

    await loadEventAdmins(savedEventId);
  }

  async function removeEventAdmin(admin: EventAdmin) {
    if (!savedEventId) return;

    const confirmed = window.confirm(
      `Remove ${
        admin.admin_display_name || admin.admin_email
      } as an admin?`
    );

    if (!confirmed) return;

    setMessage("");

    const { error } = await supabase.rpc("remove_event_admin", {
      p_event_id: savedEventId,
      p_admin_user_id: admin.admin_user_id,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(`${admin.admin_email} removed as an admin.`);

    await loadEventAdmins(savedEventId);
  }

  function buildEventData() {
    return {
      eventName: eventName.trim(),
      eventCode: eventCode.trim(),
      sport: "mma",

      eventDate: eventDate.trim(),
      eventVenue: eventVenue.trim(),
      eventStartTime: eventStartTime.trim(),
      eventDateTime: `${eventDate.trim()} ${eventStartTime.trim()}`.trim(),

      entryFee: entryFee.trim(),
      visibility: eventVisibility,

      eventStatus,
      picksOpen,

      firstPlacePercent: firstPlacePercent.trim(),
      secondPlacePercent: secondPlacePercent.trim(),
      thirdPlacePercent: thirdPlacePercent.trim(),

      fights,
    };
  }

  async function saveEvent() {
    setMessage("");

    if (!userId) {
      setMessage("You need to log in before creating an event.");
      return;
    }

    if (!eventName.trim()) {
      setMessage("Enter an event name.");
      return;
    }

    if (!eventCode.trim()) {
      setMessage("Generate or enter an event code.");
      return;
    }

    if (fights.length === 0) {
      setMessage("Create at least one fight card.");
      return;
    }

    setSaving(true);

    const eventData = buildEventData();

    if (savedEventId) {
      const { error } = await supabase
        .from("events")
        .update({
          event_data: eventData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", savedEventId);

      setSaving(false);

      if (error) {
        console.error("Event update error:", error);

        if (
          error.message.toLowerCase().includes("duplicate") ||
          error.message.toLowerCase().includes("unique")
        ) {
          setMessage(
            "That event code is already being used. Generate a new code."
          );
        } else {
          setMessage(error.message);
        }

        return;
      }

      setActiveEvent(savedEventId, eventCode);
      setAdminActiveEvent(savedEventId);

      window.dispatchEvent(
        new Event("pickem-hub-admin-events-changed")
      );

      setMessage("Event saved.");
      return;
    }

    const { data, error } = await supabase
      .from("events")
      .insert({
        created_by: userId,
        event_data: eventData,
        results_data: [],
        tiebreaker_data: {
          round: "",
          time: "",
        },
        updated_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    setSaving(false);

    if (error) {
      console.error("Event create error:", error);

      if (
        error.message.toLowerCase().includes("duplicate") ||
        error.message.toLowerCase().includes("unique")
      ) {
        setMessage(
          "That event code is already being used. Generate a new code."
        );
      } else {
        setMessage(error.message);
      }

      return;
    }

    setSavedEventId(data.id);
    setIsOwner(true);

    setActiveEvent(data.id, eventCode);
    setAdminActiveEvent(data.id);

    window.dispatchEvent(
      new Event("pickem-hub-admin-events-changed")
    );

    setMessage("Event created.");
    router.replace("/admin/mma");
  }

  function createFightCards() {
    setMessage("");

    const fightCount = Number(totalFights);

    if (!Number.isInteger(fightCount) || fightCount <= 0) {
      setMessage("Enter a valid number of fights.");
      return;
    }

    if (fightCount > 50) {
      setMessage("You can create up to 50 fight cards at a time.");
      return;
    }

    const newFights = Array.from(
      { length: fightCount },
      (_, index) => fights[index] || emptyFight()
    );

    setFights(newFights);
    setTotalFights(String(fightCount));

    setMessage(
      `${fightCount} fight card${fightCount === 1 ? "" : "s"} ready.`
    );
  }

  function updateFight(
    index: number,
    field: keyof Fight,
    value: string
  ) {
    const updated = [...fights];

    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    setFights(updated);
  }

  function removeFight(index: number) {
    const updatedFights = fights.filter(
      (_, fightIndex) => fightIndex !== index
    );

    const remainingFights =
      updatedFights.length > 0 ? updatedFights : [emptyFight()];

    setFights(remainingFights);
    setTotalFights(String(remainingFights.length));
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(eventCode);
      setMessage("Event code copied.");
    } catch {
      setMessage(`Event code: ${eventCode}`);
    }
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
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Admin
            </p>

            <h1 className="mt-3 text-4xl font-black">
              Log In Required
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              You need to log in before creating or managing events.
            </p>

            <a
              href="/login"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black"
            >
              Log In
            </a>
          </section>

          <BottomNav active="home" />
        </div>
      </main>
    );
  }

  if (!savedEventId && !newEventMode) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <div className="mx-auto min-h-screen max-w-md bg-[#0d0d0d] px-4 pb-40 pt-6">
          <section className="rounded-3xl border border-[#d6a84f]/30 bg-gradient-to-br from-[#1c1608] via-[#111111] to-black p-6 text-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
              Admin
            </p>

            <h1 className="mt-3 text-4xl font-black">
              No Event Selected
            </h1>

            <p className="mt-3 text-sm font-bold leading-6 text-zinc-500">
              Choose an event from your admin list or create a new one.
            </p>

            <a
              href="/admin"
              className="mt-5 block rounded-2xl bg-[#d6a84f] p-4 text-center font-black text-black"
            >
              My Events
            </a>

            <a
              href="/admin/mma?new=1"
              className="mt-3 block rounded-2xl border border-[#d6a84f]/30 p-4 text-center font-black text-[#d6a84f]"
            >
              Create New Event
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
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#d6a84f]">
                MMA Admin
              </p>

              <h1 className="mt-3 text-4xl font-black leading-none">
                {savedEventId ? "Edit Event" : "Create Event"}
              </h1>

              <p className="mt-2 break-words text-sm font-bold text-zinc-500">
                Logged in as {userEmail}
              </p>

              <p className="mt-2 text-xs font-black uppercase tracking-widest text-zinc-600">
                Role:{" "}
                <span className="text-[#d6a84f]">
                  {isOwner ? "Owner" : "Admin"}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-black ${
                  picksOpen
                    ? "bg-green-400 text-black"
                    : "bg-red-600 text-white"
                }`}
              >
                {picksOpen ? "OPEN" : "LOCKED"}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-black ${
                  eventVisibility === "public"
                    ? "bg-blue-500/20 text-blue-300"
                    : "bg-purple-500/20 text-purple-300"
                }`}
              >
                {eventVisibility === "public" ? "PUBLIC" : "PRIVATE"}
              </span>
            </div>
          </div>

          {savedEventId && (
            <p className="mt-4 rounded-2xl bg-black/60 p-3 text-center text-xs font-black uppercase tracking-widest text-zinc-500">
              Event ID #{savedEventId}
            </p>
          )}
        </header>

        {message && (
          <div className="mt-5 rounded-2xl border border-[#d6a84f]/30 bg-black/60 p-4 text-sm font-bold leading-6 text-[#d6a84f]">
            {message}
          </div>
        )}

        {savedEventId && (
          <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
              Event Admins
            </p>

            <h2 className="mt-2 text-2xl font-black">
              Admin Access
            </h2>

            <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
              Add people using the email attached to their account.
            </p>

            {isOwner ? (
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/50 p-4">
                <label className="mb-2 block text-sm font-black text-zinc-400">
                  Admin Email
                </label>

                <input
                  type="email"
                  value={adminEmail}
                  onChange={(event) =>
                    setAdminEmail(event.target.value)
                  }
                  placeholder="example@email.com"
                  className="w-full rounded-2xl border border-white/10 bg-[#0d0d0d] px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
                />

                <button
                  type="button"
                  disabled={addingAdmin}
                  onClick={addEventAdmin}
                  className="mt-4 w-full rounded-2xl bg-[#d6a84f] p-4 font-black text-black disabled:opacity-50"
                >
                  {addingAdmin ? "Adding..." : "Add Admin"}
                </button>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/50 p-4 text-sm font-bold text-zinc-500">
                Only the event owner can add or remove admins.
              </div>
            )}

            <div className="mt-5 space-y-3">
              {eventAdmins.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-center text-sm font-bold text-zinc-500">
                  No extra admins added yet.
                </div>
              )}

              {eventAdmins.map((admin) => (
                <div
                  key={admin.admin_user_id}
                  className="rounded-2xl border border-white/10 bg-black/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-lg font-black">
                        {admin.admin_display_name}
                      </p>

                      <p className="mt-1 break-words text-sm font-bold text-zinc-500">
                        {admin.admin_email}
                      </p>
                    </div>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => removeEventAdmin(admin)}
                        className="shrink-0 rounded-xl border border-red-500/40 px-3 py-2 text-xs font-black text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Event Code
          </p>

          <div className="mt-4 rounded-2xl bg-black/60 p-5 text-center">
            <p className="text-4xl font-black tracking-widest text-[#d6a84f]">
              {eventCode}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={copyCode}
              className="rounded-2xl border border-[#d6a84f]/30 p-4 font-black text-[#d6a84f]"
            >
              Copy Code
            </button>

            <button
              type="button"
              onClick={() => setEventCode(generateEventCode())}
              className="rounded-2xl border border-white/10 p-4 font-black text-zinc-400"
            >
              New Code
            </button>
          </div>

          <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
            Manual Event Code
          </label>

          <input
            value={eventCode}
            onChange={(event) =>
              setEventCode(event.target.value.toUpperCase())
            }
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 text-center text-xl font-black tracking-widest text-white outline-none focus:border-[#d6a84f]"
          />
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Event Details
          </p>

          <Input
            label="Event Name"
            value={eventName}
            onChange={setEventName}
            placeholder="Example: Cage Of Honor 97"
          />

          <Input
            label="Event Date"
            value={eventDate}
            onChange={setEventDate}
            placeholder="Example: Saturday, July 25"
          />

          <Input
            label="Venue"
            value={eventVenue}
            onChange={setEventVenue}
            placeholder="Example: AC Brase Arena"
          />

          <Input
            label="First Fight Time"
            value={eventStartTime}
            onChange={setEventStartTime}
            placeholder="Example: 7:00 PM"
          />

          <Input
            label="Entry Fee"
            value={entryFee}
            onChange={setEntryFee}
            placeholder="Example: 5"
          />
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Event Visibility
          </p>

          <h2 className="mt-2 text-2xl font-black">
            Who Can Find It?
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEventVisibility("public")}
              className={`rounded-2xl border p-4 text-left ${
                eventVisibility === "public"
                  ? "border-[#d6a84f] bg-[#d6a84f] text-black"
                  : "border-white/10 bg-black/50 text-zinc-300"
              }`}
            >
              <p className="text-lg font-black">Public</p>

              <p
                className={`mt-2 text-xs font-bold leading-5 ${
                  eventVisibility === "public"
                    ? "text-black/70"
                    : "text-zinc-500"
                }`}
              >
                Shows in the public MMA event list.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setEventVisibility("private")}
              className={`rounded-2xl border p-4 text-left ${
                eventVisibility === "private"
                  ? "border-[#d6a84f] bg-[#d6a84f] text-black"
                  : "border-white/10 bg-black/50 text-zinc-300"
              }`}
            >
              <p className="text-lg font-black">Private</p>

              <p
                className={`mt-2 text-xs font-bold leading-5 ${
                  eventVisibility === "private"
                    ? "text-black/70"
                    : "text-zinc-500"
                }`}
              >
                Hidden from the list. Players need the code.
              </p>
            </button>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-black/50 p-4">
            {eventVisibility === "public" ? (
              <>
                <p className="font-black text-blue-300">
                  Public Event
                </p>

                <p className="mt-1 text-sm font-bold leading-6 text-zinc-500">
                  Players can find this event on the MMA page or join
                  using its event code.
                </p>
              </>
            ) : (
              <>
                <p className="font-black text-purple-300">
                  Private Event
                </p>

                <p className="mt-1 text-sm font-bold leading-6 text-zinc-500">
                  This event will not appear in the public list.
                  Players must enter the exact event code.
                </p>
              </>
            )}
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Event Status
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPicksOpen(true)}
              className={`rounded-2xl p-4 font-black ${
                picksOpen
                  ? "bg-green-400 text-black"
                  : "border border-white/10 text-zinc-400"
              }`}
            >
              Picks Open
            </button>

            <button
              type="button"
              onClick={() => setPicksOpen(false)}
              className={`rounded-2xl p-4 font-black ${
                !picksOpen
                  ? "bg-red-600 text-white"
                  : "border border-white/10 text-zinc-400"
              }`}
            >
              Picks Locked
            </button>
          </div>

          <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
            Admin Status
          </label>

          <select
            value={eventStatus}
            onChange={(event) =>
              setEventStatus(event.target.value)
            }
            className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none focus:border-[#d6a84f]"
          >
            <option value="open">Open</option>
            <option value="locked">Locked</option>
            <option value="finished">Finished</option>
          </select>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Prize Split
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <Input
              label="1st %"
              value={firstPlacePercent}
              onChange={setFirstPlacePercent}
              placeholder="70"
            />

            <Input
              label="2nd %"
              value={secondPlacePercent}
              onChange={setSecondPlacePercent}
              placeholder="20"
            />

            <Input
              label="3rd %"
              value={thirdPlacePercent}
              onChange={setThirdPlacePercent}
              placeholder="10"
            />
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-[#d6a84f]/20 bg-[#151515] p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#d6a84f]">
            Fight Card
          </p>

          <h2 className="mt-2 text-2xl font-black">
            Fights
          </h2>

          <p className="mt-2 text-sm font-bold leading-6 text-zinc-500">
            Enter how many total fights are on the card.
          </p>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/50 p-4">
            <label className="mb-2 block text-sm font-black text-zinc-400">
              Total Fights
            </label>

            <input
              type="number"
              min="1"
              max="50"
              value={totalFights}
              onChange={(event) =>
                setTotalFights(event.target.value)
              }
              placeholder="Example: 12"
              className="w-full rounded-2xl border border-white/10 bg-[#0d0d0d] px-4 py-4 text-center text-2xl font-black text-white outline-none focus:border-[#d6a84f]"
            />

            <button
              type="button"
              onClick={createFightCards}
              className="mt-4 w-full rounded-2xl bg-[#d6a84f] p-4 font-black text-black"
            >
              Create Fight Cards
            </button>

            <p className="mt-3 text-center text-xs font-bold leading-5 text-zinc-600">
              Lowering the number removes the extra cards.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {fights.map((fight, index) => (
              <div
                key={index}
                className="rounded-2xl border border-white/10 bg-black/50 p-4"
              >
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-black text-[#d6a84f]">
                    Fight {index + 1}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFight(index)}
                    className="rounded-xl border border-red-500/30 px-3 py-2 text-xs font-black text-red-300"
                  >
                    Remove
                  </button>
                </div>

                <Input
                  label="Fighter A"
                  value={fight.fighterA}
                  onChange={(value) =>
                    updateFight(index, "fighterA", value)
                  }
                  placeholder="Fighter A"
                />

                <Input
                  label="Fighter B"
                  value={fight.fighterB}
                  onChange={(value) =>
                    updateFight(index, "fighterB", value)
                  }
                  placeholder="Fighter B"
                />

                <Input
                  label="Weight Class"
                  value={fight.weightClass}
                  onChange={(value) =>
                    updateFight(index, "weightClass", value)
                  }
                  placeholder="Example: Lightweight"
                />

                <label className="mb-2 mt-4 block text-sm font-black text-zinc-400">
                  Rounds
                </label>

                <select
                  value={fight.rounds}
                  onChange={(event) =>
                    updateFight(index, "rounds", event.target.value)
                  }
                  className="w-full rounded-2xl border border-white/10 bg-[#0d0d0d] px-4 py-4 font-bold text-white outline-none focus:border-[#d6a84f]"
                >
                  <option value="3">3 Rounds</option>
                  <option value="5">5 Rounds</option>
                </select>
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          disabled={saving}
          onClick={saveEvent}
          className="mt-5 w-full rounded-2xl bg-[#d6a84f] p-5 text-lg font-black text-black disabled:opacity-50"
        >
          {saving
            ? "Saving..."
            : savedEventId
              ? "Save Changes"
              : "Create Event"}
        </button>

        <div className="mt-3 grid grid-cols-3 gap-3">
          <a
            href="/admin"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center text-sm font-black text-[#d6a84f]"
          >
            My Events
          </a>

          <a
            href="/admin/picks"
            className="rounded-2xl border border-[#d6a84f]/30 p-4 text-center text-sm font-black text-[#d6a84f]"
          >
            Picks
          </a>

          <a
            href="/results"
            className="rounded-2xl border border-white/10 p-4 text-center text-sm font-black text-zinc-400"
          >
            Results
          </a>
        </div>

        <BottomNav active="admin" />
      </div>
    </main>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="mt-4">
      <label className="mb-2 block text-sm font-black text-zinc-400">
        {label}
      </label>

      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-4 font-bold text-white outline-none placeholder:text-zinc-600 focus:border-[#d6a84f]"
      />
    </div>
  );
}