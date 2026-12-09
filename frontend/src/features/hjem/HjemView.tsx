"use client";

import { useId, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import { usePlan } from "@/data/plan";
import { useHomeScreenInvite } from "@/features/app/home-screen-invite";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { CursorIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { nextWorkout } from "@/rules/rotation";
import { workoutName } from "@/rules/workout-name";
import { RoomScene } from "./RoomScene";

const GREETING = buddyLine(content.buddyLines, "greeting-happy") ?? "";
const ROOM_COMING_SOON = buddyLine(content.buddyLines, "room-coming-soon") ?? "";

/**
 * Hjem in Epic 1: the room scene with idle Buddy, one Speech box (the Home Screen invite
 * while it is pending, else the greeting), START ØKT and its caption strip with the next
 * Workout. Before the plan is seeded the Speech box and strip stay empty (no spinner).
 */
export function HjemView() {
  const plan = usePlan();
  const invite = useHomeScreenInvite();
  const announce = useStatus();
  const captionId = useId();
  // Until Story 1.5 builds the Gym Room, START ØKT only makes Buddy say so.
  const [started, setStarted] = useState(false);

  // No Session history yet (Stories 1.5 and 1.10 map their events onto it).
  const next = plan ? nextWorkout(plan.workouts, []) : undefined;
  const nextName = next ? workoutName(next, content) : undefined;

  let speech = "";
  let speechActions = null;
  if (started) {
    speech = ROOM_COMING_SOON;
  } else if (invite.state === "show") {
    speech = ui["install.invite"];
    speechActions = <ButtonSecondary onClick={() => void invite.dismiss()}>{ui["install.ok"]}</ButtonSecondary>;
  } else if (invite.state === "hidden" && plan) {
    speech = GREETING;
  }

  const start = () => {
    setStarted(true);
    announce(ROOM_COMING_SOON);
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
          <ButtonPrimary aria-describedby={captionId} onClick={start}>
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
