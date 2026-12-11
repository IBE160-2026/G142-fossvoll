"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ui from "@content/ui.nb.json";
import { documentTitle } from "@/app/document-title";
import { content, format } from "@/content";
import { finishZeroSetSession, useOpenSession } from "@/data/session";
import { useLatestSet, useSessionSets, type LoggedSetResult } from "@/data/sets";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { ChoiceDialog } from "@/features/kit/ChoiceDialog";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { Toast } from "@/features/kit/Toast";
import { LoggingSheet } from "@/features/logging/LoggingSheet";
import { useDocked } from "@/features/logging/use-docked";
import { buddyLine } from "@/rules/buddy-line";
import { formatDecimal, latestSet, resumeStationIndex } from "@/rules/logging";
import { exerciseDone, sessionProgress, stationCurrentExercise, stations } from "@/rules/stations";
import { workoutName } from "@/rules/workout-name";
import { XP_PER_SET } from "@/rules/xp";
import { roomContentHeight, type Spot } from "./room-layout";
import { RoomView, spotKey } from "./RoomView";
import { useRoomScale } from "./use-room-scale";

const FIRST_TIME_LINE = buddyLine(content.buddyLines, "first-time") ?? "";
const SAVE_FAILED_LINE = buddyLine(content.buddyLines, "save-failed") ?? "";

/** The open Logging sheet: its station and Exercise, a per-opening key and its focus requests. */
interface OpenSheet {
  station: number;
  /** The Exercise it logs: the tag's on arrival, the newest Set's on resume, or a "Bytt til" pick. */
  exerciseId: string;
  key: number;
  /** Grows by one per arrival or switch (focus to the title); 0 on resume (focus stays on the `<h1>`). */
  focus: number;
}

/** The focusable control for a spot: a station tag or the Garderobe button. */
const focusSpot = (key: string) => document.querySelector<HTMLElement>(`[data-spot="${key}"]`)?.focus();

/**
 * Treningsrommet, full screen (no Tab bar): the header (Back, the Workout name as the
 * `<h1>`, "Øvelse n av N") over the room generated from the open Session's snapshot, and
 * the Logging sheet: under the room on phones while Buddy stands at a station, docked as a
 * right panel on desktop and short viewports.
 *
 * A station arrival opens the sheet for the Exercise its tag shows, with focus on its
 * title; at a shared station "Bytt til <Exercise>" reopens it for another not-done Exercise
 * there. Buddy walking away collapses it and focuses where he goes (or the tag he left).
 * Each logged Set gives a Toast and one status message; editing or deleting one through its
 * pip gives one status message (Buddy's save-failed line when the write fails). Reopening the Session puts Buddy at
 * the station of its newest Set with the sheet open on that Set's Exercise. The tags, NESTE,
 * "Øvelse n av N" and the Edge chips follow the Session's live Sets. Back, and Buddy arriving at the
 * Garderobe, ask "Avslutte uten å logge noe?" while no Set is logged (a finish with Sets is
 * Story 1.10's; until then Back just returns to Hjem). With no open Session it replaces
 * itself with Hjem.
 */
export function RomScreen() {
  const router = useRouter();
  const announce = useStatus();
  const docked = useDocked();
  const scale = useRoomScale();
  const session = useOpenSession();
  const sets = useSessionSets(session?.id);
  const [asking, setAsking] = useState(false);
  // The ref guards a double tap on Avslutt; the state re-runs the redirect when a failed
  // finish clears it (e.g. the Session was finished in another tab meanwhile).
  const finishing = useRef(false);
  const [leaving, setLeaving] = useState(false);

  const [start, setStart] = useState<{ sessionId: string; station?: number } | null>(null);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const openings = useRef(0);
  const [toast, setToast] = useState<{ key: number; message: string } | null>(null);
  const toasts = useRef(0);
  // Sets that could not be saved, in order: Buddy asks until "Prøv igjen" retries them all.
  // Kept through walks and other Sets' commits, so none is dropped.
  const [failed, setFailed] = useState<(() => void)[]>([]);

  const list = useMemo(() => (session ? stations(session.snapshot) : []), [session]);
  const name = session ? (workoutName(session.snapshot, content) ?? "") : "";
  const progress = session && sets ? sessionProgress(session.snapshot, sets) : undefined;
  const station = sheet ? list[sheet.station] : undefined;
  const shown = station?.exercises.find((e) => e.exerciseId === sheet?.exerciseId);
  // "Bytt til": the station's other not-done Exercises (the sheet never switches on its own).
  const switchTo =
    station && shown && sets
      ? station.exercises.filter((e) => e !== shown && !exerciseDone(e, sets)).map((e) => e.exerciseId)
      : [];
  const latest = useLatestSet(shown?.exerciseId);
  const hasSets = (sets?.length ?? 0) > 0;

  // Once the Session and its Sets have loaded: where Buddy starts (the station of the
  // newest Set, with the sheet open there, or the door). Derived each time, never stored.
  if (session && sets && start?.sessionId !== session.id) {
    const resumeAt = resumeStationIndex(list, sets);
    const newest = latestSet(sets);
    setStart({ sessionId: session.id, station: resumeAt });
    setSheet(
      resumeAt === undefined || !newest ? null : { station: resumeAt, exerciseId: newest.exerciseId, key: 0, focus: 0 },
    );
  }

  useEffect(() => {
    if (session === null && !leaving) router.replace("/");
  }, [session, leaving, router]);

  // The static metadata title cannot hold the Workout name.
  useEffect(() => {
    if (name) document.title = documentTitle(format(ui["rom.document-title"], { workout: name }));
  }, [name]);

  // The phone sheet's body scrolls once the sheet would push the room under its least height.
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  useLayoutEffect(() => {
    const element = headerRef.current;
    if (!element) return;
    const measure = () => setHeaderHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const finish = async () => {
    if (!session || finishing.current) return;
    finishing.current = true;
    setLeaving(true);
    try {
      await finishZeroSetSession(session.id);
      // Hjem's <h1> takes focus on the view change (RouteFocus).
      router.replace("/");
    } catch (error: unknown) {
      // E.g. finished meanwhile in another tab: the live query then leaves the room.
      console.error("RepRoute: zero-Set finish failed", error);
      finishing.current = false;
      setLeaving(false);
      setAsking(false);
    }
  };

  const handleBack = () => {
    if (!session) return;
    // The Session stays open with its Sets; START ØKT resumes it.
    if (hasSets) router.push("/");
    else setAsking(true);
  };

  const handleArrive = (spot: Spot) => {
    if (spot.kind === "garderobe") {
      if (!hasSets) setAsking(true);
      return;
    }
    if (sheet?.station === spot.index) {
      setSheet({ ...sheet, focus: sheet.focus + 1 });
      return;
    }
    const arrivedAt = list[spot.index];
    if (!arrivedAt) return;
    openings.current += 1;
    setSheet({
      station: spot.index,
      exerciseId: stationCurrentExercise(arrivedAt, sets ?? []).exerciseId,
      key: openings.current,
      focus: 1,
    });
  };

  // "Bytt til <Exercise>": the sheet's form resets for it (fresh prefill and pips, keyed by
  // the Exercise inside the sheet), with focus on its title; the tag then shows it. The
  // sheet keeps its key, so it does not slide up again.
  const handleSwitch = (exerciseId: string) => {
    if (!sheet) return;
    setSheet({ ...sheet, exerciseId, focus: sheet.focus + 1 });
  };

  const handleLeave = (destination?: Spot) => {
    if (!sheet) return;
    setSheet(null);
    focusSpot(destination ? spotKey(destination) : spotKey({ kind: "station", index: sheet.station }));
  };

  const handleLogged = ({ set, number }: LoggedSetResult) => {
    const kg = formatDecimal(set.weightKg);
    toasts.current += 1;
    setToast({ key: toasts.current, message: format(ui["logging.toast"], { n: number, kg, reps: set.reps }) });
    announce(format(ui["logging.status"], { n: number, kg, reps: set.reps, xp: XP_PER_SET }));
  };

  const handleSaveFailed = (retry: () => void) => {
    setFailed((pending) => [...pending, retry]);
    announce(SAVE_FAILED_LINE);
  };

  // "Prøv igjen": every pending Set is queued again, in order (each carries its own Session,
  // Exercise and values); one that fails again comes back to the list.
  const retryFailed = () => {
    const pending = failed;
    setFailed([]);
    for (const retry of pending) retry();
  };

  // Buddy's hint in the sheet for the first Set ever of the Exercise.
  const speech = latest === null ? <SpeechBox className="mb-2" pages={[FIRST_TIME_LINE]} /> : null;

  const ready = session && sets && start?.sessionId === session.id;
  const nextExerciseId =
    session && progress?.next !== undefined ? session.snapshot.exercises[progress.next - 1]?.exerciseId : undefined;

  return (
    <main
      className={
        docked
          ? "flex h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
          : "flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
      }
    >
      <header ref={headerRef} className="relative z-10">
        <HeaderBar
          className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
          titleAs="h1"
          title={name || ui["screen.rom.title"]}
          sub={
            progress?.next
              ? format(ui["rom.progress"], { n: progress.next, total: progress.total })
              : progress && progress.total > 0
                ? ui["rom.progress.done"]
                : undefined
          }
          onBack={handleBack}
        />
      </header>
      {ready && (
        <div
          className={docked ? "flex min-h-0 flex-1 flex-row" : "flex flex-1 flex-col"}
          style={
            {
              // Room left for the phone sheet: the screen minus the header and the room's least height.
              "--logging-sheet-max-height": `max(15rem, calc(100dvh - ${headerHeight + roomContentHeight(scale)}px))`,
            } as CSSProperties
          }
        >
          <div className="relative flex min-w-0 flex-1 flex-col">
            <RoomView
              snapshot={session.snapshot}
              sets={sets}
              active={sheet ? { station: sheet.station, exerciseId: sheet.exerciseId } : undefined}
              initialStation={start.station}
              onArrive={handleArrive}
              onLeave={handleLeave}
            />
            {toast && (
              <Toast
                key={toast.key}
                message={toast.message}
                onDismiss={() => setToast(null)}
                className="absolute top-3 left-1/2 z-20 w-max max-w-[calc(100%-32px)] -translate-x-1/2"
              />
            )}
            {/* A failed save: Buddy asks in the room, whichever sheet is open (or none). */}
            {failed.length > 0 && (
              <div className="absolute inset-x-4 bottom-4 z-20">
                <SpeechBox
                  pages={[SAVE_FAILED_LINE]}
                  actions={<ButtonSecondary onClick={retryFailed}>{ui["logging.retry"]}</ButtonSecondary>}
                />
              </div>
            )}
          </div>
          {(docked || (sheet && shown)) && (
            <LoggingSheet
              key={sheet && shown ? sheet.key : "between"}
              docked={docked}
              sessionId={session.id}
              exercise={
                sheet && shown && station
                  ? { exerciseId: shown.exerciseId, plannedSets: shown.plannedSets, equipmentId: station.equipmentId }
                  : undefined
              }
              nextExerciseId={nextExerciseId}
              switchTo={switchTo}
              onSwitch={handleSwitch}
              sessionSets={sets}
              latest={latest}
              focusRequest={sheet?.focus ?? 0}
              speech={speech}
              onLogged={handleLogged}
              onSaveFailed={handleSaveFailed}
              onSetChanged={announce}
              onSetChangeFailed={() => announce(SAVE_FAILED_LINE)}
            />
          )}
        </div>
      )}
      <ChoiceDialog
        open={asking}
        question={ui["rom.finish-empty.question"]}
        options={[
          { id: "continue", label: ui["rom.finish-empty.continue"], onSelect: () => setAsking(false) },
          { id: "finish", label: ui["rom.finish-empty.finish"], onSelect: () => void finish() },
        ]}
        onCancel={() => setAsking(false)}
      />
    </main>
  );
}
