// Session history for Fremgang (FR-20). Pure: no React, no Dexie, no network.
import type { Content } from "@/content";
import { sessionMinutes } from "./finish";
import type { SessionEvent } from "./session";
import { sessionXp } from "./xp";
import { workoutName } from "./workout-name";

export interface HistoryRow {
  /** The Session id. */
  id: string;
  name: string;
  /** YYYY-MM-DD at the start. */
  localStartDate: string;
  minutes: number;
  exerciseCount: number;
  /** Frozen at the finish; 0 for a zero-Set Session. */
  loggedSetCount: number;
  /** 15 per earned Set plus the finish bonus; 0 for a zero-Set finish. */
  xp: number;
}

/**
 * One row per finished Session, newest start first. XP counts every Set ever logged in the
 * Session (`earnedBySession`, tombstones included), so a later edit or delete never lowers it;
 * a finish with no Sets earned none. Open Sessions are not listed.
 */
export function historyRows(
  events: readonly SessionEvent[],
  earnedBySession: ReadonlyMap<string, number>,
  names: Pick<Content, "splits">,
): HistoryRow[] {
  const finishes = new Map<string, Extract<SessionEvent, { type: "SessionFinished" }>>();
  for (const e of events) if (e.type === "SessionFinished") finishes.set(e.id, e);
  const rows: { at: number; row: HistoryRow }[] = [];
  for (const e of events) {
    if (e.type !== "SessionStarted") continue;
    const finish = finishes.get(e.id);
    if (!finish) continue;
    const s = e.data;
    const zero = finish.data.loggedSetCount < 1;
    rows.push({
      at: Date.parse(e.occurredAt),
      row: {
        id: e.id,
        name: workoutName(s, names) ?? "",
        localStartDate: s.localStartDate,
        minutes: sessionMinutes(e.occurredAt, finish.data.finishedAt),
        exerciseCount: s.exercises.length,
        loggedSetCount: finish.data.loggedSetCount,
        xp: zero ? 0 : sessionXp(earnedBySession.get(e.id) ?? finish.data.loggedSetCount),
      },
    });
  }
  rows.sort((a, b) => b.at - a.at || (a.row.id < b.row.id ? 1 : -1));
  return rows.map((r) => r.row);
}

const WEEKDAYS = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];
const MONTHS = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];

/** "Ons 25. nov" from YYYY-MM-DD (a calendar date, so no time zone is involved). */
export function dateLabel(localDate: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${d}. ${MONTHS[m! - 1]}`;
}
