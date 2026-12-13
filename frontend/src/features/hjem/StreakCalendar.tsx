import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { CheckIcon, CursorIcon, MoonIcon } from "@/features/kit/icons";
import type { CalendarDay, CalendarWeek } from "@/rules/streak";

const DAY_NAMES = [1, 2, 3, 4, 5, 6, 7].map((d) => ui[`streak.day.${d}` as "streak.day.1"]);
const MONTHS = Array.from({ length: 12 }, (_, i) => ui[`streak.month.${i + 1}` as "streak.month.1"]);
const INITIALS = [1, 2, 3, 4, 5, 6, 7].map((d) => ui[`week-strip.day.${d}` as "week-strip.day.1"]);

/** "Tirsdag 17. nov" for a local date (YYYY-MM-DD). */
function dateName(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  const name = DAY_NAMES[(day.getUTCDay() + 6) % 7];
  return `${name[0].toUpperCase()}${name.slice(1)} ${day.getUTCDate()}. ${MONTHS[day.getUTCMonth()]}`;
}

function cellName(day: CalendarDay): string {
  const date = dateName(day.date);
  if (day.state === "today") return format(ui[day.trained ? "streak.cell.today-trained" : "streak.cell.today"], { date });
  return format(ui[`streak.cell.${day.state}` as "streak.cell.rest"], { date });
}

function rowName(row: CalendarWeek): string {
  if (row.rest) return format(ui["streak.week.rest"], { n: row.number });
  const values = { n: row.number, count: row.count, goal: row.goal ?? 0 };
  if (row.goal === undefined) return format(ui["streak.week"], values);
  return format(ui[row.met ? "streak.week.met" : "streak.week.full"], values);
}

/**
 * The last Weeks Mon–Sun as a real table: `<abbr>` day headers, cells named by date and
 * state, a row header with the Week's count. Never colour alone (✓, ▶, hatch, moon + "Hvile").
 */
export function StreakCalendar({ rows }: { rows: readonly CalendarWeek[] }) {
  return (
    <table className="streak-calendar mb-1 w-full table-fixed border-separate border-spacing-y-1">
      <caption className="sr-only">{ui["streak.title"]}</caption>
      <colgroup>
        <col className="streak-col-head" />
      </colgroup>
      <thead>
        <tr>
          <td className="streak-head" />
          {DAY_NAMES.map((name, i) => (
            <th key={name} scope="col" className="streak-head type-caption">
              <abbr title={name} className="no-underline">
                {INITIALS[i]}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.week} className="streak-row" data-rest={row.rest ? "true" : undefined}>
            <th scope="row" className="streak-rowhead type-caption text-left">
              <span className="sr-only">{rowName(row)}</span>
              <span aria-hidden="true" className="flex items-center gap-1 whitespace-nowrap leading-tight">
                <span>{format(ui["streak.week"], { n: row.number })}</span>
                {row.rest ? (
                  <span className="flex items-center gap-1">
                    <MoonIcon scale={2} />
                    {ui["streak.rest"]}
                  </span>
                ) : (
                  row.goal !== undefined && (
                    <span>
                      {row.count}/{row.goal}
                      {row.met && " ★"}
                    </span>
                  )
                )}
              </span>
            </th>
            {row.days.map((day) => (
              <td key={day.date} className="p-0">
                <span className="streak-cell" data-state={day.trained && day.state !== "today" ? "trained" : day.state} data-trained={day.trained ? "true" : undefined}>
                  <span className="sr-only">{cellName(day)}</span>
                  <span aria-hidden="true">
                    {day.trained ? <CheckIcon scale={2} /> : day.state === "today" ? <CursorIcon scale={2} /> : null}
                  </span>
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
