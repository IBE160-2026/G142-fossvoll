"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { usePlan } from "@/data/plan";
import { startOrResumeSession, useSessionEvents } from "@/data/session";
import { useHomeScreenInvite } from "@/features/app/home-screen-invite";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { CursorIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { buddyLine } from "@/rules/buddy-line";
import { nextWorkout } from "@/rules/rotation";
import { toRotationHistory } from "@/rules/session";
import { workoutName } from "@/rules/workout-name";
import { RoomScene } from "./RoomScene";

const GREETING = buddyLine(content.buddyLines, "greeting-happy") ?? "";

/**
 * Hjem in Epic 1: the room scene with idle Buddy, one Speech box (the Home Screen invite
 * while it is pending, else the greeting), START ØKT and its caption strip with the next
 * Workout. Before the plan is seeded the Speech box and strip stay empty (no spinner).
 */
export function HjemView() {
  const router = useRouter();
  const plan = usePlan();
  const sessionEvents = useSessionEvents();
  const invite = useHomeScreenInvite();
  const captionId = useId();
  const starting = useRef(false);

  // The next Workout follows the finished Sessions (a zero-Set finish never advances it).
  const next = plan && sessionEvents ? nextWorkout(plan.workouts, toRotationHistory(sessionEvents)) : undefined;
  const nextName = next ? workoutName(next, content) : undefined;

  useEffect(() => {
    router.prefetch("/rom");
  }, [router]);

  let speech = "";
  let speechActions = null;
  if (invite.state === "show") {
    speech = ui["install.invite"];
    speechActions = <ButtonSecondary onClick={() => void invite.dismiss()}>{ui["install.ok"]}</ButtonSecondary>;
  } else if (invite.state === "hidden" && plan) {
    speech = GREETING;
  }

  // START ØKT: start a Session on the next Workout (or reopen the open one), then the room.
  // No spinner and no confirmation; a failed write stores nothing and the next tap retries.
  const start = async () => {
    if (!next || starting.current) return;
    starting.current = true;
    try {
      await startOrResumeSession(next);
      router.push("/rom");
    } catch (error: unknown) {
      console.error("RepRoute: could not start the Session", error);
    } finally {
      starting.current = false;
    }
  };

  return (
    <div className="flex flex-col">
      <h1 tabIndex={-1} className="sr-only">
        {ui["screen.hjem.title"]}
      </h1>
      {/* Full bleed: under the header, across the gutters. */}
      <div className="-mx-gutter-mobile -mt-6 tablet:-mx-gutter-wide">
        <RoomScene />
      </div>
      {/* The Speech box overlaps the floor, as in the mock. */}
      <div className="relative mx-auto -mt-[40px] flex w-full max-w-[480px] flex-col gap-(--spacing-card-gap)">
        <SpeechBox pages={[speech]} actions={speechActions} />
        <div>
          <ButtonPrimary aria-describedby={captionId} onClick={() => void start()}>
            <CursorIcon scale={3} className="mr-3 inline-block" />
            {ui["hjem.start"]}
          </ButtonPrimary>
          <RpgBox className="mt-2 min-h-hit-min px-4 py-2">
            <p id={captionId} className="type-caption">
              {nextName ? format(ui["hjem.next"], { workout: nextName }) : ""}
            </p>
          </RpgBox>
        </div>
      </div>
    </div>
  );
}
