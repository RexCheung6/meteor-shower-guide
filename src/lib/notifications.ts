import { editions, eventKey } from "./showers";
import { getSavedLocale } from "./locale";

const ENABLED_KEY = "mss.notificationsEnabled";
const LAST_NOTICE_KEY = "mss.lastMeteorNotice";

export function notificationsEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === "true";
}

export async function enableNotifications(): Promise<NotificationPermission | "unsupported"> {
  if (!("Notification" in window)) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission === "granted") localStorage.setItem(ENABLED_KEY, "true");
  return permission;
}

export function disableNotifications(): void {
  localStorage.removeItem(ENABLED_KEY);
}

export function maybeNotifyUpcomingShower(): void {
  if (!notificationsEnabled() || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = Date.now();
  const next = editions.find((s) => {
    // A civil date does not imply an exact 48-hour reminder.
    const dt = Date.parse(s.peakUTC) - now;
    return s.precision !== "date" && dt > 0 && dt <= 48 * 3_600_000;
  });
  if (!next) return;
  const noticeKey = eventKey(next);
  if (localStorage.getItem(LAST_NOTICE_KEY) === noticeKey) return;
  if (getSavedLocale() === "zh") {
    new Notification("流星雨观测指南", { body: `${next.names.zh}预计在 48 小时内迎来极大。出发前请查看云量。` });
  } else {
    new Notification("Meteor Shower Guide", {
      body: `${next.names.en} may peak within 48 hours. Check cloud cover before heading out.`
    });
  }
  localStorage.setItem(LAST_NOTICE_KEY, noticeKey);
}
