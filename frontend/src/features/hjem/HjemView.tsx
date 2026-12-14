"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { content, format } from "@/content";
import type { Workout } from "@/data/db";
import { useAccount } from "@/data/account";
import { useFirstSplitChosenAt, useGoalChanges } from "@/data/goals";
import { usePlan } from "@/data/plan";
import { deviceTimeZone, useUserName, useUserSettings } from "@/data/user-settings";
import { closeStaleZeroSetSession, useOpenSession, useSessionEvents, useStaleSessions } from "@/data/session";
import { ExpiredPrompt } from "@/features/account/ExpiredPrompt";
import { PendingAccountPrompt } from "@/features/account/PendingAccountPrompt";
import { usePermission, usePushSupport } from "@/features/push/use-weekly-greeting";
import { WEEKLY_ASK_LINE, WeeklyAsk } from "@/features/push/WeeklyAsk";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { useHomeScreenInvite } from "@/features/app/home-screen-invite";
import { ButtonPrimary } from "@/features/kit/ButtonPrimary";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { ChoiceDialog } from "@/features/kit/ChoiceDialog";
import { CursorIcon, RightIcon } from "@/features/kit/icons";
import { RpgBox } from "@/features/kit/RpgBox";
import { SpeechBox } from "@/features/kit/SpeechBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine, pickLine } from "@/rules/buddy-line";
import { mood as moodOf, type Mood } from "@/rules/mood";
import { nextWorkout } from "@/rules/rotation";
import { isoWeek } from "@/rules/iso-week";
import { localDate } from "@/rules/local-date";
import { toRotationHistory } from "@/rules/session";
import { signUpWeek } from "@/rules/signup-week";
import { reachedMilestone, streaks } from "@/rules/streak";
import { countingDates } from "@/rules/weekly-goal";
import { workoutName } from "@/rules/workout-name";
import {
  clearMilestoneCheck,
  clearZeroSetNotice,
  peekLastGreeting,
  peekMilestoneCheck,
  peekZeroSetNotice,
  requestFinishOnArrival,
  setLastGreeting,
} from "./notices";
import { RoomScene } from "./RoomScene";
import { hjemSpeechKind, mayBeReplacedByEmote } from "./speech";
import { UkemalCard } from "./UkemalCard";
import { useStartSession } from "@/features/app/use-start-session";
import { WorkoutPickerSheet, type PickerRow } from "./WorkoutPickerSheet";

const SWITCH_ID = "hjem-switch";

const ASK_LINE = buddyLine(content.buddyLines, "account-ask") ?? "";
const AGAIN_LINE = buddyLine(content.buddyLines, "signin-again") ?? "";

/**
 * Hjem in Epic 1: the room scene with idle Buddy, one Speech box (the Home Screen invite
 * while it is pending, else the greeting), START ØKT and its caption strip with the next
 * Workout. Before the plan is seeded the Speech box and strip stay empty (no spinner).
 */
export function HjemView() {
  const router = useRouter();
  const plan = usePlan();
  // Buddy's lines carry the User's name when there is one, else their no-name variant.
  const name = useUserName();
  const zeroSetLine = buddyLine(content.buddyLines, "zero-set", name) ?? "";
  const sessionEvents = useSessionEvents();
  const invite = useHomeScreenInvite();
  const account = useAccount();
  const { online } = useConnectivity();
  const captionId = useId();
  const announce = useStatus();
  // Buddy's kind line after a zero-Set finish: the Speech box text and the one status message.
  const [zeroSet] = useState(peekZeroSetNotice);
  const stale = useStaleSessions();
  const closing = useRef(new Set<string>());
  const [dismissed, setDismissed] = useState<string | null>(null);
  // The newest stale Session with Sets asks (one dialog at a time); one without closes silently.
  const asking = stale?.find((s) => s.liveSetCount > 0 && s.id !== dismissed);

  // A finish just reached a Streak milestone? Derived from the Streak with and without that
  // Session; the id is in memory only, so a reload shows the normal Hjem.
  const goals = useGoalChanges();
  const splitAt = useFirstSplitChosenAt();
  const [checkId] = useState(peekMilestoneCheck);
  useEffect(() => {
    if (checkId) clearMilestoneCheck();
  }, [checkId]);
  const loaded = sessionEvents !== undefined && stale !== undefined && goals !== undefined && splitAt !== undefined;
  const today = localDate(new Date(), deviceTimeZone());
  let milestone: number | undefined;
  let firstWeek = false;
  let hasFinishedSet = false;
  let mood: Mood = "happy";
  if (loaded) {
    const dates = countingDates(sessionEvents, stale);
    hasFinishedSet = dates.length > 0;
    const signUp = signUpWeek(goals[0]?.effectiveFromWeek, splitAt ?? undefined, deviceTimeZone());
    mood = moodOf(dates, signUp, today);
    if (checkId) {
      const without = countingDates(
        sessionEvents.filter((e) => e.id !== checkId),
        stale,
      );
      milestone = reachedMilestone(streaks(without, goals, today), streaks(dates, goals, today));
    }
    firstWeek = signUp === isoWeek(today);
  }
  const milestoneLine =
    milestone === undefined
      ? undefined
      : milestone === 4
        ? buddyLine(content.buddyLines, "milestone-4", name)
        : format(buddyLine(content.buddyLines, "milestone", name) ?? "", { weeks: milestone });
  const firstWeekLine = firstWeek ? buddyLine(content.buddyLines, "first-week", name) : undefined;

  // Buddy's Mood greeting: one of several lines, never the one shown last (kept in memory).
  const settings = useUserSettings();
  const ready = loaded && plan !== undefined && settings !== undefined;
  // Buddy asks about the Monday greeting once, after the first finished Session with a Set, and
  // only where this device can take a push and the browser has not blocked it already.
  const pushSupport = usePushSupport();
  const permission = usePermission();
  const weeklyAsk =
    ready && hasFinishedSet && settings.weeklyGreeting === undefined && pushSupport === "ok" && permission !== "denied";
  const moodGreeting = useMemo(
    () => (ready ? pickLine(content.buddyLines, mood === "sad" ? "greeting-sad" : "greeting-happy", name, peekLastGreeting()) : undefined),
    [ready, mood, name],
  );
  useEffect(() => {
    if (moodGreeting) setLastGreeting(moodGreeting.id);
  }, [moodGreeting]);
  // The Emote bubble's message names the button; a tap shows it in the Speech box (announced once).
  const emoteMessage = !ready
    ? ""
    : mood === "sad"
      ? (buddyLine(content.buddyLines, "emote-sad") ?? "")
      : (milestoneLine ?? moodGreeting?.text ?? "");
  const [spoken, setSpoken] = useState<string | null>(null);
  const tapEmote = () => {
    setSpoken(emoteMessage);
    announce(emoteMessage);
  };

  const zeroSetAnnounced = useRef(false);
  useEffect(() => {
    if (!zeroSet || zeroSetAnnounced.current) return;
    zeroSetAnnounced.current = true;
    announce(zeroSetLine);
    clearZeroSetNotice();
  }, [zeroSet, announce, zeroSetLine]);

  useEffect(() => {
    for (const s of stale ?? []) {
      if (s.liveSetCount > 0 || closing.current.has(s.id)) continue;
      closing.current.add(s.id);
      // A failed close is retried on the next open.
      closeStaleZeroSetSession(s).catch((error: unknown) => console.error("RepRoute: stale close failed", error));
    }
  }, [stale]);

  // The next Workout follows the finished Sessions (a zero-Set finish never advances it).
  const next = plan && sessionEvents ? nextWorkout(plan.workouts, toRotationHistory(sessionEvents)) : undefined;
  // "Bytt ▶": a pick for this visit only (never stored); dropped when its Workout is gone.
  const [pickedId, setPickedId] = useState<string | undefined>();
  const [pickerOpen, setPickerOpen] = useState(false);
  const picked = pickedId ? [...(plan?.workouts ?? []), ...(plan?.ownWorkouts ?? [])].find((w) => w.id === pickedId) : undefined;
  const chosen = picked ?? next;
  // An open Session (not a stale one) is what START ØKT reopens, whatever was picked: the strip
  // names that Workout and "Bytt" stays away, so the caption never names a Workout that will not open.
  const open = useOpenSession();
  const openNow = open && !(stale ?? []).some((s) => s.id === open.id) ? open : undefined;
  const openName = openNow ? workoutName(openNow.snapshot, content) : undefined;
  const chosenName = openName ?? (chosen ? workoutName(chosen, content) : undefined);
  const row = (w: Workout, isNext = false): PickerRow => ({ id: w.id, name: workoutName(w, content) ?? "", next: isNext });

  useEffect(() => {
    router.prefetch("/rom");
    router.prefetch("/plan");
  }, [router]);

  const kind = hjemSpeechKind({
    zeroSet,
    inviteState: invite.state,
    account,
    online,
    hasPlan: Boolean(plan),
    weeklyAsk,
  });
  let speech = "";
  let speechActions = null;
  if (kind === "zero-set") {
    speech = zeroSetLine;
  } else if (kind === "install-invite") {
    speech = ui["install.invite"];
    speechActions = <ButtonSecondary onClick={() => void invite.dismiss()}>{ui["install.ok"]}</ButtonSecondary>;
  } else if (kind === "pending-account" && account.state === "pending") {
    // An account made offline: Buddy asks for the password each time the app opens online,
    // until the account exists.
    speech = ASK_LINE;
    speechActions = <PendingAccountPrompt pendingEmail={account.email} />;
  } else if (kind === "expired-login" && account.state === "account") {
    // The login ran out: Buddy asks until the User signs in again or says "Ikke nå".
    speech = AGAIN_LINE;
    speechActions = <ExpiredPrompt email={account.email} />;
  } else if (kind === "weekly-ask") {
    speech = WEEKLY_ASK_LINE;
    speechActions = <WeeklyAsk onReply={setSpoken} />;
  } else if (kind === "greeting") {
    speech = milestoneLine ?? firstWeekLine ?? moodGreeting?.text ?? "";
  }
  if (spoken !== null && mayBeReplacedByEmote(kind)) speech = spoken;

  const start = useStartSession(plan !== undefined && sessionEvents !== undefined, chosen, picked !== undefined, () => setPickedId(undefined));

  const continueStale = () => {
    if (!asking) return;
    setDismissed(asking.id);
    router.push("/rom");
  };
  const finishStale = () => {
    if (!asking) return;
    requestFinishOnArrival(asking.id);
    setDismissed(asking.id);
    router.push("/rom");
  };

  return (
    <div className="flex flex-col tablet:grid tablet:grid-cols-2 tablet:items-start tablet:gap-x-6">
      <h1 tabIndex={-1} className="sr-only">
        {ui["screen.hjem.title"]}
      </h1>
      {/* Full bleed: under the header, across the gutters (tablet: the left column). */}
      <div className="-mx-gutter-mobile -mt-6 tablet:mx-0 tablet:mt-0">
        <RoomScene mood={mood} emoteMessage={emoteMessage} onEmoteTap={tapEmote} />
      </div>
      {/* The Speech box overlaps the floor, as in the mock (tablet: right column, no overlap). */}
      <div className="relative mx-auto -mt-[40px] flex w-full max-w-[480px] flex-col gap-(--spacing-card-gap) tablet:mt-0">
        <SpeechBox pages={[speech]} actions={speechActions} />
        <UkemalCard />
        <div>
          <ButtonPrimary aria-describedby={captionId} onClick={() => void start()}>
            <CursorIcon scale={3} className="mr-3 inline-block" />
            {ui["hjem.start"]}
          </ButtonPrimary>
          <RpgBox className="mt-2 flex min-h-hit-min flex-wrap items-center justify-between gap-x-4 px-4 py-2">
            <p id={captionId} className="type-caption">
              {chosenName ? format(ui[openName ? "hjem.open" : "hjem.next"], { workout: chosenName }) : ""}
            </p>
            {chosen && !openNow && (
              <button
                type="button"
                id={SWITCH_ID}
                aria-haspopup="dialog"
                onClick={() => setPickerOpen(true)}
                className="text-link type-body inline-flex min-h-(--text-link-min-height) items-center gap-2 px-1"
              >
                {ui["hjem.switch"]}
                <RightIcon scale={2} />
              </button>
            )}
          </RpgBox>
        </div>
      </div>
      <WorkoutPickerSheet
        open={pickerOpen}
        planRows={(plan?.workouts ?? []).map((w) => row(w, w.id === next?.id))}
        ownRows={(plan?.ownWorkouts ?? []).map((w) => row(w))}
        currentId={chosen?.id}
        returnFocusId={SWITCH_ID}
        onPick={(id) => {
          setPickedId(id === next?.id ? undefined : id);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
      <ChoiceDialog
        open={asking !== undefined}
        question={ui["hjem.stale.question"]}
        options={[
          { id: "continue", label: ui["hjem.stale.continue"], onSelect: continueStale },
          { id: "finish", label: ui["hjem.stale.finish"], onSelect: finishStale },
        ]}
        onCancel={continueStale}
      />
    </div>
  );
}
