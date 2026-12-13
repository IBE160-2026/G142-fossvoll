"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ui from "@content/ui.nb.json";
import { content, dateName, exerciseName, exerciseOf, format } from "@/content";
import { useSessionEvents } from "@/data/session";
import { useSessionSets } from "@/data/sets";
import { SetActions, type SetActionsOutcome, type SetActionsTarget } from "@/features/logging/SetActions";
import { BackIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { sessionMinutes } from "@/rules/finish";
import { formatDecimal } from "@/rules/logging";
import { setGroups } from "@/rules/session-detail";
import { workoutName } from "@/rules/workout-name";
import { SetRow } from "./SetRow";

/** The address never changes while this view is mounted. */
const subscribeNever = () => () => {};

/**
 * Økt-detalj: a finished Session's Sets by Exercise, one row per live Set. A row opens the Set
 * Choice dialog (edit or delete through the repository). Level, goal, Streak and Mood read the
 * frozen finish count, so a fix here never moves them, and XP is never taken back. The
 * `<h1>` is always the same element, so route focus finds it before the data has loaded.
 */
export function OktDetaljView() {
  // The id is read from the address on the client, not with `useSearchParams` (which would put the
  // whole page, `<h1>` included, behind a Suspense boundary, so route focus would find no heading).
  // `null` on the server and while hydrating.
  const search = useSyncExternalStore(subscribeNever, () => window.location.search, () => null);
  const id = search === null ? undefined : (new URLSearchParams(search).get("id") ?? undefined);
  const events = useSessionEvents();
  const sets = useSessionSets(id);
  const announce = useStatus();
  const heading = useRef<HTMLHeadingElement>(null);
  const [target, setTarget] = useState<(SetActionsTarget & { equipmentId: string }) | undefined>();
  const openings = useRef(0);
  // Where focus goes once the dialog has closed: back to the row (named, because Safari does not
  // focus a button on tap or click, so the dialog has no invoker to return to), or to the heading
  // after a delete, when the row is gone. Runs after the dialog's own focus return.
  const [refocus, setRefocus] = useState<{ to: string | null; seq: number } | null>(null);
  useEffect(() => {
    if (!refocus) return;
    if (refocus.to === null) heading.current?.focus();
    else document.querySelector<HTMLElement>(`[data-set-id="${refocus.to}"]`)?.focus();
  }, [refocus]);

  const started = events?.find((e) => e.type === "SessionStarted" && e.id === id);
  const finished = events?.find((e) => e.type === "SessionFinished" && e.id === id);
  const loaded = search !== null && events !== undefined && sets !== undefined;
  const found = started?.type === "SessionStarted" && finished?.type === "SessionFinished" ? { started, finished } : undefined;

  let title: string = ui["okt.title"];
  if (loaded) title = found ? (workoutName(found.started.data, content) ?? ui["okt.title"]) : ui["okt.not-found"];
  const caption = found
    ? format(ui["okt.caption"], {
        date: dateName(found.started.data.localStartDate, "short"),
        minutes: format(ui["fremgang.minutes"], { count: sessionMinutes(found.started.occurredAt, found.finished.data.finishedAt) }),
      })
    : undefined;
  const groups = found && sets ? setGroups(found.started.data.exercises, sets) : [];

  const close = (outcome: SetActionsOutcome) => {
    const n = target?.n ?? 0;
    const setId = target?.set.id ?? null;
    setTarget(undefined);
    setRefocus((r) => ({ to: outcome.kind === "deleted" ? null : setId, seq: (r?.seq ?? 0) + 1 }));
    if (outcome.kind === "edited") {
      announce(format(ui["logging.set.status-edited"], { n, kg: formatDecimal(outcome.set.weightKg), reps: formatDecimal(outcome.set.reps) }));
    } else if (outcome.kind === "deleted") {
      announce(format(ui["logging.set.status-deleted"], { n }));
    } else if (outcome.kind === "failed") {
      announce(ui["okt.failed"]);
    }
  };

  return (
    <div className="flex flex-col gap-(--spacing-card-gap)">
      <Link href="/fremgang" className="text-link type-body inline-flex min-h-(--text-link-min-height) items-center gap-2 self-start px-1">
        <BackIcon scale={2} />
        {ui["okt.back"]}
      </Link>
      <RpgBox as="section" drop className="flex flex-col gap-1 px-4 py-3">
        <h1 ref={heading} tabIndex={-1} className="type-sheet-title">
          {title}
        </h1>
        {caption && <p className="type-caption">{caption}</p>}
      </RpgBox>
      {loaded && found && groups.length === 0 && <p className="type-body px-1">{ui["okt.no-sets"]}</p>}
      {groups.map((group) => (
        <RpgBox key={group.exerciseId} as="section" aria-labelledby={`okt-${group.exerciseId}`}>
          <h2 id={`okt-${group.exerciseId}`} className="type-label-caps px-4 pt-3 uppercase">
            {exerciseName(group.exerciseId)}
          </h2>
          <ul className="divide-y divide-current/20">
            {group.sets.map(({ n, set, edited }) => (
              <SetRow
                key={set.id}
                n={n}
                set={set}
                edited={edited}
                onOpen={() => {
                  openings.current += 1;
                  setTarget({
                    n,
                    set,
                    opening: openings.current,
                    equipmentId: group.equipmentId ?? exerciseOf(group.exerciseId)?.equipmentId ?? "",
                  });
                }}
              />
            ))}
          </ul>
        </RpgBox>
      ))}
      <SetActions target={target} equipmentId={target?.equipmentId ?? ""} onClose={close} />
    </div>
  );
}
