"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { documentTitle } from "@/app/document-title";
import { content, format } from "@/content";
import { recordSessionFeedback } from "@/data/session";
import { useUserName } from "@/data/user-settings";
import { Buddy } from "@/features/hjem/Buddy";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { RightIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { Segmented } from "@/features/kit/Segmented";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { XpBar } from "@/features/kit/XpBar";
import { buddyLine } from "@/rules/buddy-line";
import { ENERGIES, FEELINGS, finishFeedbackCategory, type Energy, type Feeling } from "@/rules/finish";

/** Buddy on the Finish view draws at the room's 3×. */
const FINISH_BUDDY_SCALE = 3;
const SPEECH_ID = "finish-speech";

export interface FinishViewProps {
  sessionId: string;
  /** The Workout's name ("Helkropp A"). */
  workout: string;
  /** Exercises in the Session snapshot. */
  exerciseCount: number;
  /** The frozen live Set count. */
  loggedSetCount: number;
  /** Whole minutes from the start to the finish, at least 1. */
  minutes: number;
  /** The Session XP bar's total (shown full). */
  xpTotal: number;
  /** The Session's XP: 15 per earned Set plus the finish bonus. */
  xp: number;
  /** The Level after this finish. */
  level: number;
}

const plural = (n: number, one: string, other: string) => format(n === 1 ? one : other, { n });

/**
 * The Finish view, full screen (no Tab bar), shown in place of the Gym Room after a finish
 * with Sets: glowing, cheering Buddy; one Level-up card ("Økt fullført!" / "Nivå n!" as the
 * `<h1>`, the summary, a full XP bar, "+X XP" with one twinkle burst); two skippable
 * questions; Buddy's feedback line; FERDIG → Hjem. Focus goes to the heading with one status
 * message. FERDIG writes one `SessionFeedback` when at least one answer was given (a failed
 * write is logged and Hjem still follows).
 */
export function FinishView({
  sessionId,
  workout,
  exerciseCount,
  loggedSetCount,
  minutes,
  xpTotal,
  xp,
  level,
}: FinishViewProps) {
  const router = useRouter();
  const announce = useStatus();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [feeling, setFeeling] = useState<Feeling | undefined>();
  const [energy, setEnergy] = useState<Energy | undefined>();
  const [skipped, setSkipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const announced = useRef(false);

  useEffect(() => {
    document.title = documentTitle(ui["finish.document-title"]);
    headingRef.current?.focus();
    if (announced.current) return;
    announced.current = true;
    announce(format(ui["finish.status"], { level, xp }));
  }, [announce, level, xp]);

  const name = useUserName();
  const line = buddyLine(content.buddyLines, finishFeedbackCategory(feeling, energy), name) ?? "";
  const [levelBefore, levelAfter] = ui["finish.level"].split("{level}");

  const skip = () => {
    setFeeling(undefined);
    setEnergy(undefined);
    setSkipped(true);
    // The questions go away: focus moves to Buddy's (now skip) line.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#${SPEECH_ID} p`)?.focus());
  };

  const done = async () => {
    if (busy) return;
    setBusy(true);
    if (feeling || energy) {
      try {
        await recordSessionFeedback(sessionId, { feeling, energy });
      } catch (error: unknown) {
        console.error("RepRoute: could not save the Finish answers", error);
      }
    }
    // Hjem's <h1> takes focus on the view change (RouteFocus).
    router.replace("/");
  };

  return (
    <main className="finish-view mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-(--spacing-card-gap) px-gutter-mobile pt-[calc(var(--spacing-4)+env(safe-area-inset-top))] pb-[calc(var(--spacing-6)+env(safe-area-inset-bottom))]">
      <div className="finish-scene flex justify-center pt-2">
        <Buddy label={ui["buddy.a11y.happy"]} scale={FINISH_BUDDY_SCALE} pose="cheer" glow />
      </div>

      <section aria-labelledby="finish-heading" className="level-up-card px-box px-outline px-bevel px-drop @container px-4 pt-3 pb-4">
        <h1
          id="finish-heading"
          ref={headingRef}
          tabIndex={-1}
          className="level-up-headline type-pixel-hero uppercase @max-[340px]:type-pixel-label"
        >
          <span className="block">{ui["finish.heading"]}</span>{" "}
          <span className="block">
            {levelBefore}
            <span className="level-up-numeral">{level}</span>
            {levelAfter}
          </span>
        </h1>
        <p className="level-up-summary mt-1 mb-3">
          {format(ui["finish.summary"], {
            workout,
            exercises: plural(exerciseCount, ui["finish.exercises.one"], ui["finish.exercises.other"]),
            sets: plural(loggedSetCount, ui["finish.sets.one"], ui["finish.sets.other"]),
            minutes: format(ui["finish.minutes"], { n: minutes }),
          })}
        </p>
        <XpBar
          label={ui["xp.bar.label"]}
          description={ui["xp.bar.description"]}
          value={xpTotal}
          max={xpTotal}
          valueText={format(ui["xp.bar.valuetext.session"], { xp: xpTotal, total: xpTotal })}
        />
        <p className="mt-3 flex items-center gap-3">
          <Twinkle />
          <span className="level-up-xp type-value-lg">{format(ui["finish.xp"], { xp })}</span>
          <span className="type-pixel-label uppercase">{ui["hud.xp"]}</span>
        </p>
      </section>

      {!skipped && (
        <RpgBox as="section" aria-labelledby="finish-questions" className="finish-questions flex flex-col gap-3 px-4 pt-2 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="finish-questions" className="type-body">
              {ui["finish.questions.title"]}
            </h2>
            <button
              type="button"
              className="text-link type-body inline-flex min-h-(--text-link-min-height) items-center gap-2 px-1"
              onClick={skip}
            >
              {ui["finish.questions.skip"]}
              <RightIcon scale={2} />
            </button>
          </div>
          <Segmented
            label={ui["finish.feeling.question"]}
            options={FEELINGS.map((id) => ({ id, label: ui[`finish.feeling.${id}`] }))}
            value={feeling}
            onChange={setFeeling}
          />
          <Segmented
            label={ui["finish.energy.question"]}
            options={ENERGIES.map((id) => ({ id, label: ui[`finish.energy.${id}`] }))}
            value={energy}
            onChange={setEnergy}
          />
        </RpgBox>
      )}

      <SpeechBox id={SPEECH_ID} pages={[line]} />

      <ButtonPrimary busy={busy} onClick={() => void done()}>
        {ui["finish.done"]}
      </ButtonPrimary>
    </main>
  );
}

/**
 * One twinkle burst beside the XP total: a 4-point pixel star in the `xp` tokens that blinks
 * twice (≤ 2 Hz, 1.2 s), then stays. Static under reduced motion. Decorative.
 */
function Twinkle() {
  return (
    <svg
      className="level-up-twinkle shrink-0"
      width={27}
      height={27}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path className="level-up-twinkle-outline" d="M3 0h3v3h3v3h-3v3h-3v-3h-3v-3h3z" />
      <path className="level-up-twinkle-fill" d="M4 1h1v3h3v1h-3v3h-1v-3h-3v-1h3z" />
    </svg>
  );
}
