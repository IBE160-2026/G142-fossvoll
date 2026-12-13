"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import ui from "@content/ui.nb.json";
import { content, exerciseName, format, howToOf } from "@/content";
import type { SetRecord } from "@/data/db";
import { useEffortScale } from "@/data/user-settings";
import { logSet, type LoggedSetResult } from "@/data/sets";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { Segmented } from "@/features/kit/Segmented";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { cx } from "@/features/kit/cx";
import { CheckIcon, CursorIcon, RightIcon } from "@/features/kit/icons";
import type { Effort } from "@/rules/effort-scale";
import type { Nudge } from "@/rules/nudge";
import { buddyLine } from "@/rules/buddy-line";
import {
  formatDecimal,
  formatRest,
  latestSet,
  parseDecimal,
  prefill,
  setNumber,
  setPips,
  type SetPip,
  type SetValues,
} from "@/rules/logging";
import { HowToDialog } from "./HowToDialog";
import { EffortControl, useEffortField } from "./EffortField";
import { SetActions, type SetActionsOutcome, type SetActionsTarget } from "./SetActions";
import { SetSteppers, useSetFields } from "./SetFields";

/** A failed write is retried silently after these delays (ms) before Buddy asks. */
export const SAVE_RETRY_DELAYS_MS = [200, 1000] as const;

const REST_LINE = buddyLine(content.buddyLines, "rest") ?? "";
const NUDGE_LINE = buddyLine(content.buddyLines, "nudge") ?? "";

/** Buddy's nudge message for these weights ("Du har tatt 60 kg to uker på rad. Klar for 62,5 kg i dag?"). */
export function nudgeMessage(nudge: Nudge): string {
  return format(NUDGE_LINE, { kg: formatDecimal(nudge.previousKg), next: formatDecimal(nudge.suggestedKg) });
}
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The Exercise the sheet is open for, at a station. */
export interface SheetExercise {
  exerciseId: string;
  plannedSets: number;
  equipmentId: string;
}

interface LoggingSheetProps {
  /** The 360 px right panel beside the room (desktop, short viewports). */
  docked: boolean;
  sessionId: string;
  /** Open at a station for this Exercise; `undefined` between stations (docked only). */
  exercise?: SheetExercise;
  /** Between stations (docked): the NESTE Exercise, by id; `undefined` when all are done (the Garderobe). */
  nextExerciseId?: string;
  /** At a shared station: its other not-done Exercises (ids), each offered as "Bytt til <Exercise>". */
  switchTo?: readonly string[];
  /** "Bytt til <Exercise>" tapped: reopen the sheet for that Exercise. */
  onSwitch?: (exerciseId: string) => void;
  /** The Session's live Sets. */
  sessionSets: readonly SetRecord[];
  /**
   * The newest Set of the open Exercise in any Session (the prefill), read once by the
   * caller: `undefined` while loading, `null` for the first Set ever.
   */
  latest?: SetRecord | null;
  /** Grows by one for each request to move focus to the title (an arrival); 0 never moves it. */
  focusRequest: number;
  /** Buddy's hint in the caption strip, in place of its usual first line ("Første gang! …"). */
  hint?: string;
  /**
   * A progression nudge for Set 1 of the open Exercise: the kg starts at the suggestion, Buddy's
   * message and the step / keep choice show above the Steppers, and the Set logs its answer.
   */
  nudge?: Nudge;
  /** A Set committed: called once per Set, in tap order. */
  onLogged: (result: LoggedSetResult) => void;
  /** A Set could not be saved, even after the silent retries; `retry` tries it once more. */
  onSaveFailed: (retry: () => void) => void;
  /** A logged Set was edited or deleted through its pip: the one status message for it. */
  onSetChanged: (message: string) => void;
  /** Editing or deleting a Set failed (nothing changed; not retried). */
  onSetChangeFailed: () => void;
}

/**
 * The Logging sheet. On a phone it sits under the room (sticky to the bottom, sliding up);
 * docked it is a 360 px right panel that stays up between stations. At a station: the
 * Exercise as the title, "Bytt til <Exercise>" for a shared station's other not-done
 * Exercises, "Sett n av N", Set pips, kg and reps Steppers prefilled from the newest Set of
 * that Exercise, a sticky LOGG SETT and a caption strip with the rest state. A done pip opens
 * its Set's Choice dialog (Endre sett · Slett sett). Docked between
 * stations it points at the NESTE Exercise, or at the Garderobe once all are done.
 */
export function LoggingSheet({ docked, exercise, nextExerciseId, ...rest }: LoggingSheetProps) {
  const titleId = useId();
  const nextId = useId();
  if (!exercise) {
    if (!docked) return null;
    return (
      <section aria-labelledby={`${nextId} ${titleId}`} className="logging-sheet" data-docked="">
        <div className="logging-sheet-body flex flex-col gap-2">
          <p id={nextId} className="type-label-caps text-ink-muted uppercase">
            {ui["logging.docked.next"]}
          </p>
          <h2 id={titleId} tabIndex={-1} className="logging-sheet-title">
            {nextExerciseId ? exerciseName(nextExerciseId) : ui["logging.docked.garderobe"]}
          </h2>
          <p className="logging-sheet-caption logging-sheet-strip px-box px-outline mt-2 px-3 py-2">
            {nextExerciseId ? ui["logging.docked.go"] : ui["logging.docked.finish"]}
          </p>
        </div>
      </section>
    );
  }
  return (
    <section
      aria-labelledby={titleId}
      className="logging-sheet stepper-container"
      data-docked={docked ? "" : undefined}
    >
      {/* Keyed by the Exercise: "Bytt til" resets the form without remounting the sheet. */}
      <OpenSheet key={exercise.exerciseId} titleId={titleId} exercise={exercise} {...rest} />
    </section>
  );
}

type OpenSheetProps = Omit<LoggingSheetProps, "docked" | "exercise" | "nextExerciseId"> & {
  titleId: string;
  exercise: SheetExercise;
};

function OpenSheet({
  titleId,
  sessionId,
  exercise,
  sessionSets,
  latest,
  focusRequest,
  hint,
  nudge,
  switchTo = [],
  onSwitch,
  onLogged,
  onSaveFailed,
  onSetChanged,
  onSetChangeFailed,
}: OpenSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pipsRef = useRef<HTMLOListElement>(null);
  const [howToOpen, setHowToOpen] = useState(false);
  const hasHowTo = howToOf(exercise.exerciseId) !== undefined;

  useEffect(() => {
    if (focusRequest > 0) titleRef.current?.focus();
  }, [focusRequest]);

  // The done pip whose Set the Choice dialog is open for.
  const [actions, setActions] = useState<SetActionsTarget | undefined>(undefined);
  const openings = useRef(0);
  // Where focus goes once the dialog has closed: back to the pip, or the title after a
  // delete. This effect runs after the dialog's own (it is a child), so it has the last word.
  const [refocus, setRefocus] = useState<{ to: "pip" | "title"; n: number; seq: number } | null>(null);
  useEffect(() => {
    if (!refocus) return;
    if (refocus.to === "title") titleRef.current?.focus();
    else pipsRef.current?.querySelector<HTMLElement>(`[data-pip="${refocus.n}"]`)?.focus();
  }, [refocus]);

  const openActions = (pip: SetPip<SetRecord>) => {
    if (!pip.set) return;
    openings.current += 1;
    setActions({ n: pip.n, set: pip.set, opening: openings.current });
  };
  const closeActions = (outcome: SetActionsOutcome) => {
    if (!actions) return;
    const { n } = actions;
    setActions(undefined);
    setRefocus((r) => ({ to: outcome.kind === "deleted" ? "title" : "pip", n, seq: (r?.seq ?? 0) + 1 }));
    if (outcome.kind === "edited") {
      const { weightKg, reps } = outcome.set;
      onSetChanged(format(ui["logging.set.status-edited"], { n, kg: formatDecimal(weightKg), reps }));
    } else if (outcome.kind === "deleted") {
      onSetChanged(format(ui["logging.set.status-deleted"], { n }));
    } else if (outcome.kind === "failed") {
      onSetChangeFailed();
    }
  };

  const count = setNumber(sessionSets, exercise.exerciseId);
  const meta = format(ui["logging.meta"], { n: count + 1, total: exercise.plannedSets });
  // Rest: since the last Set logged in this Session.
  const lastLogged = latestSet(sessionSets)?.loggedAt;

  const top = (
    <>
      <div className="flex min-h-hit-min flex-wrap items-center gap-x-2">
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="logging-sheet-title mr-auto">
          {exerciseName(exercise.exerciseId)}
        </h2>
        {hasHowTo && (
          <button
            type="button"
            className="how-to-button -ml-1"
            aria-haspopup="dialog"
            aria-label={format(ui["logging.how-to.open"], { exercise: exerciseName(exercise.exerciseId) })}
            onClick={() => setHowToOpen(true)}
          >
            <span className="how-to-button-square" aria-hidden="true">?</span>
          </button>
        )}
        <SetPips
          listRef={pipsRef}
          pips={setPips(exercise.plannedSets, sessionSets, exercise.exerciseId)}
          onOpen={openActions}
        />
      </div>
      {/* The row is always there, so the sheet keeps one height at every station. */}
      <div className="min-h-(--text-link-min-height)">
      {switchTo.length > 0 && (
        <ul className="flex flex-wrap gap-x-4">
          {switchTo.map((id) => (
            <li key={id}>
              <button
                type="button"
                className="text-link type-body logging-switch inline-flex min-h-(--text-link-min-height) items-center gap-2 px-1 text-left"
                onClick={() => onSwitch?.(id)}
              >
                {format(ui["logging.switch"], { exercise: exerciseName(id) })}
                <RightIcon scale={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
      </div>
      <p className="logging-sheet-meta">{latest ? format(ui["logging.meta.from-last"], { meta }) : meta}</p>
      {hasHowTo && <HowToDialog open={howToOpen} exerciseId={exercise.exerciseId} onClose={() => setHowToOpen(false)} />}
      <SetActions target={actions} equipmentId={exercise.equipmentId} onClose={closeActions} />
    </>
  );

  return (
    <SetForm
      sessionId={sessionId}
      exercise={exercise}
      initial={
        latest === undefined
          ? undefined
          : nudge
            ? { ...prefill(latest).values, weightKg: nudge.suggestedKg }
            : prefill(latest).values
      }
      lastLogged={lastLogged}
      hint={hint}
      nudge={nudge}
      onLogged={onLogged}
      onSaveFailed={onSaveFailed}
    >
      {top}
    </SetForm>
  );
}

/**
 * Set pips, one per planned Set plus one per logged Set past the plan: done ✓, now ▶,
 * to-do empty; each states its state in text. A done pip is a button named by its Set
 * ("Sett 2, 60 kilo, 8 reps, logget") that opens that Set's Choice dialog.
 */
function SetPips({
  pips,
  listRef,
  onOpen,
}: {
  pips: SetPip<SetRecord>[];
  listRef: Ref<HTMLOListElement>;
  onOpen: (pip: SetPip<SetRecord>) => void;
}) {
  return (
    <ol ref={listRef} className="set-pips -mr-2.5 flex flex-wrap" aria-label={ui["logging.pips.label"]}>
      {pips.map((pip) => {
        const { n, state, set } = pip;
        const box = (
          <span className="set-pip-box" aria-hidden="true">
            {state === "done" && <CheckIcon scale={2} />}
            {state === "now" && <CursorIcon scale={2} />}
          </span>
        );
        if (state === "done" && set) {
          const label = format(ui["logging.pip.done"], { n, kg: formatDecimal(set.weightKg), reps: set.reps });
          return (
            <li key={n} className="set-pip" data-state={state}>
              <button
                type="button"
                className="set-pip-button"
                aria-haspopup="dialog"
                data-pip={n}
                onClick={() => onOpen(pip)}
              >
                {box}
                <span className="sr-only">{label}</span>
              </button>
            </li>
          );
        }
        const label = format(ui[state === "now" ? "logging.pip.now" : "logging.pip.todo"], { n });
        return (
          <li key={n} className="set-pip" data-state={state}>
            {box}
            <span className="sr-only">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** What one tap on LOGG SETT writes: the values and the optional rating. */
type SetToLog = SetValues & { effort?: Effort; nudge?: Nudge };

interface SetFormProps {
  /** The top of the sheet body: title, pips, the Bytt til row and the meta line. */
  children: ReactNode;
  sessionId: string;
  exercise: SheetExercise;
  /** The prefill; `undefined` while it loads (a local read): the form waits, so its values never jump. */
  initial: SetValues | undefined;
  /** When the last Set of this Session was logged (UTC ISO), for the rest count-up. */
  lastLogged: string | undefined;
  /** Buddy's hint, in place of the caption strip's first line. */
  hint?: string;
  nudge?: Nudge;
  onLogged: LoggingSheetProps["onLogged"];
  onSaveFailed: LoggingSheetProps["onSaveFailed"];
}

/**
 * The scrolling body (its top, then the Steppers) and the sticky foot (LOGG SETT and the
 * caption strip). Each tap captures its values and is chained after the taps before it, so
 * none is dropped and none waits on anything else.
 */
function SetForm({
  children,
  sessionId,
  exercise,
  initial,
  lastLogged,
  hint,
  nudge,
  onLogged,
  onSaveFailed,
}: SetFormProps) {
  const fields = useSetFields(initial);
  const effort = useEffortField(useEffortScale());
  const queue = useRef<Promise<void>>(Promise.resolve());

  /** Writes one Set: silent retries, then Buddy asks (and his "Prøv igjen" queues it again). */
  const write = async (set: SetToLog): Promise<void> => {
    const input = { sessionId, exerciseId: exercise.exerciseId, ...set };
    for (let attempt = 0; ; attempt++) {
      let result: LoggedSetResult;
      try {
        result = await logSet(input);
      } catch (error: unknown) {
        if (attempt >= SAVE_RETRY_DELAYS_MS.length) {
          console.error("RepRoute: could not save the Set", error);
          onSaveFailed(() => enqueue(set));
          return;
        }
        await sleep(SAVE_RETRY_DELAYS_MS[attempt]);
        continue;
      }
      // Acknowledged only after the commit.
      onLogged(result);
      return;
    }
  };
  const enqueue = (set: SetToLog) => {
    // The chain never breaks: a later tap still logs after anything that went wrong.
    queue.current = queue.current
      .then(() => write(set))
      .catch((error: unknown) => console.error("RepRoute: Set acknowledgement failed", error));
  };

  const log = () => {
    const values = fields.check();
    const rated = effort.check();
    if (!values || !rated) return;
    enqueue({
      ...values,
      ...(rated.effort ? { effort: rated.effort } : {}),
      ...(nudge ? { nudge: { previousKg: nudge.previousKg, suggestedKg: nudge.suggestedKg } } : {}),
    });
    // Every Set starts at "Ikke valgt".
    effort.reset();
  };

  return (
    <>
      <div className="logging-sheet-body">
        {children}
        {fields.ready && nudge && <NudgeChoice nudge={nudge} kg={fields.kg} onPick={fields.setKg} />}
        {fields.ready && <SetSteppers fields={fields} equipmentId={exercise.equipmentId} suggestedKg={nudge?.suggestedKg} />}
        {fields.ready && <EffortControl field={effort} />}
      </div>
      {fields.ready && (
        <div className="logging-sheet-foot">
          <ButtonPrimary onClick={log}>{ui["logging.log"]}</ButtonPrimary>
          {/* Two lines at all times (the line, then the rest count-up), so the sheet never changes height. */}
          <div className={cx("logging-sheet-strip logging-sheet-strip-fixed px-box px-outline mt-3 px-3 py-1 text-center")}>
            <p className="logging-sheet-caption">
              {hint ?? (lastLogged ? REST_LINE : ui["logging.caption.ready"])}
            </p>
            {lastLogged && <RestCountUp key={lastLogged} since={lastLogged} />}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Buddy's nudge in the sheet: his message, the Segmented "62,5 kg · ny!" / "Behold 60 kg" (it
 * sets kg; its selection follows kg, none for another weight) and the caption.
 */
function NudgeChoice({ nudge, kg, onPick }: { nudge: Nudge; kg: string; onPick: (kg: string) => void }) {
  const typed = parseDecimal(kg);
  const value = typed === nudge.suggestedKg ? "step" : typed === nudge.previousKg ? "keep" : undefined;
  const weight = (choice: "step" | "keep") => (choice === "step" ? nudge.suggestedKg : nudge.previousKg);
  return (
    <div className="logging-nudge mt-1 mb-2 flex flex-col gap-2">
      <SpeechBox pages={[nudgeMessage(nudge)]} />
      <Segmented
        label={ui["nudge.choice.label"]}
        labelHidden
        options={[
          { id: "step", label: format(ui["nudge.choice.step"], { kg: formatDecimal(nudge.suggestedKg) }) },
          { id: "keep", label: format(ui["nudge.choice.keep"], { kg: formatDecimal(nudge.previousKg) }) },
        ]}
        value={value}
        onChange={(choice) => onPick(formatDecimal(weight(choice)))}
      />
      <p className="logging-sheet-caption">{ui["nudge.caption"]}</p>
    </div>
  );
}

/** "Pause m:ss" since the last log, ticking each second. Not a live region: never announced. */
function RestCountUp({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="logging-sheet-caption logging-rest-count-up tabular-nums">
      {format(ui["logging.rest.count-up"], { time: formatRest(now - Date.parse(since)) })}
    </p>
  );
}
