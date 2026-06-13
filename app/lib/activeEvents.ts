export const ACTIVE_EVENT_ID_KEY = "pickem-hub-active-event-id";
export const ACTIVE_EVENT_CODE_KEY = "pickem-hub-active-event-code";

export const ADMIN_ACTIVE_EVENT_ID_KEY = "pickem-hub-admin-active-event-id";

export function getActiveEventId() {
  if (typeof window === "undefined") return 1;

  const saved = localStorage.getItem(ACTIVE_EVENT_ID_KEY);
  const eventId = Number(saved);

  if (!saved || Number.isNaN(eventId) || eventId <= 0) {
    return 1;
  }

  return eventId;
}

export function setActiveEvent(id: number | string, code?: string) {
  if (typeof window === "undefined") return;

  localStorage.setItem(ACTIVE_EVENT_ID_KEY, String(id));

  if (code) {
    localStorage.setItem(ACTIVE_EVENT_CODE_KEY, code);
  }
}

export function getAdminActiveEventId() {
  if (typeof window === "undefined") return null;

  const saved = localStorage.getItem(ADMIN_ACTIVE_EVENT_ID_KEY);
  const eventId = Number(saved);

  if (!saved || Number.isNaN(eventId) || eventId <= 0) {
    return null;
  }

  return eventId;
}

export function setAdminActiveEvent(id: number | string) {
  if (typeof window === "undefined") return;

  localStorage.setItem(ADMIN_ACTIVE_EVENT_ID_KEY, String(id));
}

export function clearAdminActiveEvent() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(ADMIN_ACTIVE_EVENT_ID_KEY);
}