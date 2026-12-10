"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { content, format, kgStepOf } from "@/content";
import type { SetRecord } from "@/data/db";
import { logSet, type LoggedSetResult } from "@/data/sets";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { cx } from "@/features/kit/cx";
import { CheckIcon, CursorIcon, RightIcon } from "@/features/kit/icons";
import { Stepper } from "@/features/kit/Stepper";
import { buddyLine } from "@/rules/buddy-line";
import {
  formatDecimal,
  formatRest,
  latestSet,
  MAX_KG,
  parseDecimal,
  prefill,
  REPS_STEP,
  setNumber,
  validateSet,
  validKg,
  validReps,
  type SetField,
  type SetValues,
} from "@/rules/logging";

/** A failed write is retried silently after these delays (ms) before Buddy asks. */
export const SAVE_RETRY_DELAYS_MS = [200, 1000] as const;

const REST_LINE = buddyLine(content.buddyLines, "rest") ?? "";
const exerciseName = (id: string) => content.exercises.find((e) => e.id === id)?.name ?? id;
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
  /** Buddy's Speech box over the form ("Første gang! …"). */
  speech?: ReactNode;
  /** A Set committed: called once per Set, in tap order. */
  onLogged: (result: LoggedSetResult) => void;
  /** A Set could not be saved, even after the silent retries; `retry` tries it once more. */
  onSaveFailed: (retry: () => void) => void;
}

/**
 * The Logging sheet. On a phone it sits under the room (sticky to the bottom, sliding up);
 * docked it is a 360 px right panel that stays up between stations. At a station: the
 * Exercise as the title, "Bytt til <Exercise>" for a shared station's other not-done
 * Exercises, "Sett n av N", Set pips, kg and reps Steppers prefilled from the newest Set of
 * that Exercise, a sticky LOGG SETT and a caption strip with the rest state. Docked between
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
  speech,
  switchTo = [],
  onSwitch,
  onLogged,
  onSaveFailed,
}: OpenSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusRequest > 0) titleRef.current?.focus();
  }, [focusRequest]);

  const count = setNumber(sessionSets, exercise.exerciseId);
  const meta = format(ui["logging.meta"], { n: count + 1, total: exercise.plannedSets });
  // Rest: since the last Set logged in this Session.
  const lastLogged = latestSet(sessionSets)?.loggedAt;

  const top = (
    <>
      {speech}
      <div className="flex min-h-hit-min flex-wrap items-center gap-x-2">
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="logging-sheet-title mr-auto">
          {exerciseName(exercise.exerciseId)}
        </h2>
        <SetPips planned={exercise.plannedSets} done={count} />
      </div>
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
      <p className="logging-sheet-meta">{latest ? format(ui["logging.meta.from-last"], { meta }) : meta}</p>
    </>
  );

  return (
    <SetForm
      sessionId={sessionId}
      exercise={exercise}
      initial={latest === undefined ? undefined : prefill(latest).values}
      lastLogged={lastLogged}
      onLogged={onLogged}
      onSaveFailed={onSaveFailed}
    >
      {top}
    </SetForm>
  );
}

/** Planned Set pips: done ✓, now ▶, to-do empty; each states its state in text. */
function SetPips({ planned, done }: { planned: number; done: number }) {
  return (
    <ol className="set-pips -mr-2.5 flex" aria-label={ui["logging.pips.label"]}>
      {Array.from({ length: planned }, (_, i) => {
        const state = i < done ? "done" : i === done ? "now" : "todo";
        const n = i + 1;
        const label = format(
          ui[state === "done" ? "logging.pip.done" : state === "now" ? "logging.pip.now" : "logging.pip.todo"],
          {
            n,
          },
        );
        return (
          <li key={n} className="set-pip" data-state={state}>
            <span className="set-pip-box" aria-hidden="true">
              {state === "done" && <CheckIcon scale={2} />}
              {state === "now" && <CursorIcon scale={2} />}
            </span>
            <span className="sr-only">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

interface SetFormProps {
  /** The top of the sheet body: Speech box, title, pips and meta line. */
  children: ReactNode;
  sessionId: string;
  exercise: SheetExercise;
  /** The prefill; `undefined` while it loads (a local read): the form waits, so its values never jump. */
  initial: SetValues | undefined;
  /** When the last Set of this Session was logged (UTC ISO), for the rest count-up. */
  lastLogged: string | undefined;
  onLogged: LoggingSheetProps["onLogged"];
  onSaveFailed: LoggingSheetProps["onSaveFailed"];
}

/**
 * The scrolling body (its top, then the Steppers) and the sticky foot (LOGG SETT and the
 * caption strip). Each tap captures its values and is chained after the taps before it, so
 * none is dropped and none waits on anything else.
 */
function SetForm({ children, sessionId, exercise, initial, lastLogged, onLogged, onSaveFailed }: SetFormProps) {
  const typed = (values: SetValues) => ({ kg: formatDecimal(values.weightKg), reps: formatDecimal(values.reps) });
  const [values, setValues] = useState(() => (initial ? typed(initial) : null));
  // The prefill arrived after the first render: fill in once (later Sets never overwrite what is typed).
  if (values === null && initial) setValues(typed(initial));
  const kg = values?.kg ?? "";
  const reps = values?.reps ?? "";
  const kgRef = useRef<HTMLInputElement>(null);
  const repsRef = useRef<HTMLInputElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const kgValid = validKg(parseDecimal(kg));
  const repsValid = validReps(parseDecimal(reps));
  // "Sjekk tallet" shows only once a field was left invalid or LOGG SETT was tried, never
  // while typing; a valid value clears it at once.
  const [flagged, setFlagged] = useState<Record<SetField, boolean>>({ weightKg: false, reps: false });
  const flag = (field: SetField, on: boolean) => setFlagged((f) => (f[field] === on ? f : { ...f, [field]: on }));
  const setKg = (next: string) => {
    setValues((v) => v && { ...v, kg: next });
    if (validKg(parseDecimal(next))) flag("weightKg", false);
  };
  const setReps = (next: string) => {
    setValues((v) => v && { ...v, reps: next });
    if (validReps(parseDecimal(next))) flag("reps", false);
  };
  const kgInvalid = flagged.weightKg && !kgValid;
  const repsInvalid = flagged.reps && !repsValid;

  /** Writes one Set: silent retries, then Buddy asks (and his "Prøv igjen" queues it again). */
  const write = async (set: SetValues): Promise<void> => {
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
  const enqueue = (set: SetValues) => {
    // The chain never breaks: a later tap still logs after anything that went wrong.
    queue.current = queue.current
      .then(() => write(set))
      .catch((error: unknown) => console.error("RepRoute: Set acknowledgement failed", error));
  };

  const log = () => {
    const result = validateSet({ weightKg: kg, reps });
    if (!result.ok) {
      for (const field of result.invalid) flag(field, true);
      (result.invalid[0] === "weightKg" ? kgRef : repsRef).current?.focus();
      return;
    }
    enqueue(result.values);
  };

  return (
    <>
      <div className="logging-sheet-body">
        {children}
        {values && (
          <div className="stepper-pair mt-3 mb-2">
            <Stepper
              label={ui["stepper.kg.label"]}
              unit={ui["stepper.kg.unit"]}
              value={kg}
              onValueChange={setKg}
              step={kgStepOf(exercise.equipmentId)}
              min={0}
              max={MAX_KG}
              valueText={(value) => format(ui["stepper.kg.valuetext"], { value })}
              decreaseLabel={ui["stepper.kg.decrease"]}
              increaseLabel={ui["stepper.kg.increase"]}
              invalid={kgInvalid}
              invalidText={ui["stepper.invalid"]}
              inputRef={kgRef}
              onBlur={() => !kgValid && flag("weightKg", true)}
            />
            <Stepper
              label={ui["stepper.reps.label"]}
              unit={ui["stepper.reps.unit"]}
              value={reps}
              onValueChange={setReps}
              step={REPS_STEP}
              min={1}
              valueText={(value) => format(ui["stepper.reps.valuetext"], { value })}
              decreaseLabel={ui["stepper.reps.decrease"]}
              increaseLabel={ui["stepper.reps.increase"]}
              invalid={repsInvalid}
              invalidText={ui["stepper.invalid"]}
              inputRef={repsRef}
              onBlur={() => !repsValid && flag("reps", true)}
            />
          </div>
        )}
      </div>
      {values && (
        <div className="logging-sheet-foot">
          <ButtonPrimary onClick={log}>{ui["logging.log"]}</ButtonPrimary>
          <div className={cx("logging-sheet-strip px-box px-outline mt-3 px-3 py-1 text-center")}>
            {lastLogged ? (
              <>
                <p className="logging-sheet-caption">{REST_LINE}</p>
                <RestCountUp key={lastLogged} since={lastLogged} />
              </>
            ) : (
              <p className="logging-sheet-caption">{ui["logging.caption.ready"]}</p>
            )}
          </div>
        </div>
      )}
    </>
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
