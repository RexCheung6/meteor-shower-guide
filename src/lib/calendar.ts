import type { Shower } from "../types";
import { eventKey, peakEnd } from "./showers";

function escapeICS(value: string): string {
  return value.replace(/[\\;,]/g, (match) => `\\${match}`).replace(/\r?\n/g, "\\n");
}

function icsDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

// RFC 5545 content lines are folded at 75 octets, not 75 Unicode characters.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let folded = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += char;
    bytes += size;
  }
  return folded;
}

type CalendarEvent = { shower: Shower; title: string; description: string };
export function buildICS({ shower, title, description }: CalendarEvent): string {
  const times =
    shower.precision === "date"
      ? [
          `DTSTART;VALUE=DATE:${shower.peakUTC.replaceAll("-", "")}`,
          `DTEND;VALUE=DATE:${icsDate(new Date(peakEnd(shower))).slice(0, 8)}`
        ]
      : [
          `DTSTART:${icsDate(new Date(shower.peakUTC))}`,
          ...(shower.peakEndUTC ? [`DTEND:${icsDate(new Date(shower.peakEndUTC))}`] : [])
        ];
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Meteor Shower Guide//EN",
    "BEGIN:VEVENT",
    `UID:${eventKey(shower)}@meteor-shower-guide`,
    `DTSTAMP:${icsDate(new Date())}`,
    ...times,
    "TRANSP:TRANSPARENT",
    `SUMMARY:${escapeICS(title)}`,
    `DESCRIPTION:${escapeICS(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    ""
  ]
    .map(fold)
    .join("\r\n");
}

export function downloadICS(event: CalendarEvent): void {
  const blob = new Blob([buildICS(event)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${eventKey(event.shower).replace(":", "-")}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
