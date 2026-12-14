"use client";

import { useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { removeLocalData, signOut } from "@/data/account";
import { useOutboxCount } from "@/data/sync-store";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { useStatus } from "@/features/kit/StatusRegion";
import { syncEngine } from "@/sync";

/** The two steps of leaving an account: choose (log out, keeping the data) and confirm removing it. */
export type LogoutStep = "logout" | "remove";

interface LogoutPanelProps {
  step: LogoutStep;
  /** Whether a login is held: only then is there something to push first. */
  loggedIn: boolean;
  onStep: (step: LogoutStep) => void;
  /** Leaves the panel (done, or cancelled). */
  onClose: () => void;
}

/** One last push before logging out or clearing the phone; never waits long, never blocks it. */
async function lastPush(): Promise<void> {
  await Promise.race([syncEngine.trigger(), new Promise<void>((resolve) => setTimeout(resolve, 3000))]);
}

/**
 * Logging out and removing the data, in place in Konto. Logging out keeps everything on the
 * phone. Removing is a separate step with its own confirmation, which names how many changes
 * are not synced yet and says it cannot be undone; it clears everything but the device id and
 * reloads into onboarding. Neither is the default.
 */
export function LogoutPanel({ step, loggedIn, onStep, onClose }: LogoutPanelProps) {
  const announce = useStatus();
  const unsynced = useOutboxCount();
  const [busy, setBusy] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);

  const logOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await lastPush();
      await signOut();
      announce(ui["account.signout.done"]);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setRemoveFailed(false);
    try {
      if (loggedIn) await lastPush();
      await removeLocalData();
      // A clean start: the app reloads into onboarding with nothing held in memory.
      window.location.assign("/"); // eslint-disable-line @next/next/no-location-assign-relative-destination -- a full reload, on purpose
    } catch (cause: unknown) {
      console.error("RepRoute: could not remove the local data", cause);
      setRemoveFailed(true);
      setBusy(false);
    }
  };

  if (step === "logout") {
    return (
      <div className="flex flex-col gap-2">
        <p>{ui["account.logout.choose"]}</p>
        <ButtonSecondary type="button" onClick={() => void logOut()}>
          {ui["account.logout.keep"]}
        </ButtonSecondary>
        <ButtonSecondary type="button" onClick={() => onStep("remove")}>
          {ui["account.logout.remove"]}
        </ButtonSecondary>
        <ButtonSecondary type="button" onClick={onClose}>
          {ui["account.logout.cancel"]}
        </ButtonSecondary>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2" role="group" aria-label={ui["account.remove.open"]}>
      <p>{ui["account.remove.confirm"]}</p>
      {(unsynced ?? 0) > 0 && <p className="font-bold">{format(ui["account.remove.unsynced"], { n: unsynced ?? 0 })}</p>}
      {removeFailed && <p role="alert">{ui["account.remove.failed"]}</p>}
      <ButtonSecondary type="button" onClick={() => void remove()}>
        {ui["account.remove.yes"]}
      </ButtonSecondary>
      <ButtonSecondary type="button" onClick={onClose}>
        {ui["account.logout.cancel"]}
      </ButtonSecondary>
    </div>
  );
}
