"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { documentTitle } from "@/app/document-title";
import { content, format } from "@/content";
import { finishZeroSetSession, useOpenSession } from "@/data/session";
import { ChoiceDialog } from "@/features/kit/ChoiceDialog";
import { HeaderBar } from "@/features/kit/HeaderBar";
import { sessionProgress } from "@/rules/stations";
import { workoutName } from "@/rules/workout-name";
import { RoomView } from "./RoomView";

/**
 * Treningsrommet, full screen (no Tab bar): the header (Back, the Workout name as the
 * `<h1>`, "Øvelse n av N") over the room generated from the open Session's snapshot.
 * Back, and Buddy arriving at the Garderobe, ask "Avslutte uten å logge noe?"; Avslutt
 * writes a zero-Set finish and returns to Hjem. A station arrival does nothing yet (the
 * Logging sheet comes in Story 1.7). With no open Session it replaces itself with Hjem.
 */
export function RomScreen() {
  const router = useRouter();
  const session = useOpenSession();
  const [asking, setAsking] = useState(false);
  // The ref guards a double tap on Avslutt; the state re-runs the redirect when a failed
  // finish clears it (e.g. the Session was finished in another tab meanwhile).
  const finishing = useRef(false);
  const [leaving, setLeaving] = useState(false);

  const name = session ? (workoutName(session.snapshot, content) ?? "") : "";
  const progress = session ? sessionProgress(session.snapshot) : undefined;

  useEffect(() => {
    if (session === null && !leaving) router.replace("/");
  }, [session, leaving, router]);

  // The static metadata title cannot hold the Workout name.
  useEffect(() => {
    if (name) document.title = documentTitle(format(ui["rom.document-title"], { workout: name }));
  }, [name]);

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

  return (
    <main className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="relative z-10">
        <HeaderBar
          className="pt-[calc(var(--spacing-2)+env(safe-area-inset-top))]"
          titleAs="h1"
          title={name || ui["screen.rom.title"]}
          sub={progress?.next ? format(ui["rom.progress"], { n: progress.next, total: progress.total }) : undefined}
          onBack={() => session && setAsking(true)}
        />
      </header>
      {session && (
        <RoomView
          snapshot={session.snapshot}
          onArrive={(spot) => {
            if (spot.kind === "garderobe") setAsking(true);
          }}
        />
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
