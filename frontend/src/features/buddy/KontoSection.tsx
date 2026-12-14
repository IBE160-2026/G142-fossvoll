"use client";

import { useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { removeLocalData, signOut, useAccount } from "@/data/account";
import { useLastSyncedAt, useOutboxCount } from "@/data/sync-store";
import { deviceTimeZone } from "@/data/user-settings";
import { SignInForm } from "@/features/account/SignInForm";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { useStatus } from "@/features/kit/StatusRegion";
import { clockTime } from "@/rules/clock-time";
import { syncEngine } from "@/sync";

type Panel = "none" | "signin" | "logout" | "remove";

/** One last push before logging out or clearing the phone; never waits long, never blocks it. */
async function lastPush(): Promise<void> {
  await Promise.race([syncEngine.trigger(), new Promise<void>((resolve) => setTimeout(resolve, 3000))]);
}

/**
 * Innstillinger → Konto. An account shows its email and the sync status ("Synket kl. 14:02",
 * "Venter på nett", or that the login has run out), with "Logg ut". Logging out keeps the data
 * on the phone; removing it is a separate step with its own confirmation, in place. A phone
 * that was logged out shows its email and "Logg inn" (only that account can sign in) and the
 * removal. A pending account says it is made when the connection is back, and any phone
 * without an account can "Logg inn". Nothing here is announced except the outcome of a tap.
 */
export function KontoSection() {
  const announce = useStatus();
  const account = useAccount();
  const { online } = useConnectivity();
  const syncedAt = useLastSyncedAt();
  const unsynced = useOutboxCount();
  const [panel, setPanel] = useState<Panel>("none");
  const [busy, setBusy] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);
  if (account.state === "loading") return null;

  const close = () => setPanel("none");

  const logOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await lastPush();
      await signOut();
      announce(ui["account.signout.done"]);
      close();
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setRemoveFailed(false);
    try {
      if (account.state === "account") await lastPush();
      await removeLocalData();
      // A clean start: the app reloads into onboarding with nothing held in memory.
      window.location.assign("/"); // eslint-disable-line @next/next/no-location-assign-relative-destination -- a full reload, on purpose
    } catch (cause: unknown) {
      console.error("RepRoute: could not remove the local data", cause);
      setRemoveFailed(true);
      setBusy(false);
    }
  };

  const email = account.state === "account" || account.state === "pending" || account.state === "signed-out" ? account.email : "";
  const syncLine =
    account.state !== "account"
      ? undefined
      : account.expired
        ? ui["innstillinger.konto.expired"]
        : online && syncedAt
          ? format(ui["innstillinger.konto.synced"], { time: clockTime(syncedAt, deviceTimeZone()) })
          : ui["innstillinger.konto.waiting"];

  return (
    <RpgBox as="section" aria-labelledby="konto-title" className="flex flex-col gap-2 px-4 py-3">
      <h2 id="konto-title" className="type-body font-bold">
        {ui["innstillinger.konto.title"]}
      </h2>
      {account.state === "account" && <p>{format(ui["innstillinger.konto.email"], { email })}</p>}
      {account.state === "signed-out" && (
        <>
          <p>{format(ui["innstillinger.konto.email"], { email })}</p>
          <p className="type-caption">{ui["innstillinger.konto.signed-out"]}</p>
        </>
      )}
      {account.state === "pending" && <p>{ui["innstillinger.konto.pending"]}</p>}
      {syncLine && <p className="type-caption">{syncLine}</p>}

      {panel === "signin" && (
        <SignInForm
          initialEmail={account.state === "pending" ? email : ""}
          lockedEmail={account.state === "account" || account.state === "signed-out" ? email : undefined}
          onCancel={close}
          onSignedIn={close}
        />
      )}

      {panel === "logout" && (
        <div className="flex flex-col gap-2">
          <p>{ui["account.logout.choose"]}</p>
          <ButtonSecondary type="button" onClick={() => void logOut()}>
            {ui["account.logout.keep"]}
          </ButtonSecondary>
          <ButtonSecondary type="button" onClick={() => setPanel("remove")}>
            {ui["account.logout.remove"]}
          </ButtonSecondary>
          <ButtonSecondary type="button" onClick={close}>
            {ui["account.logout.cancel"]}
          </ButtonSecondary>
        </div>
      )}

      {panel === "remove" && (
        <div className="flex flex-col gap-2" role="group" aria-label={ui["account.remove.open"]}>
          <p>{ui["account.remove.confirm"]}</p>
          {(unsynced ?? 0) > 0 && (
            <p className="font-bold">{format(ui["account.remove.unsynced"], { n: unsynced ?? 0 })}</p>
          )}
          {removeFailed && <p role="alert">{ui["account.remove.failed"]}</p>}
          <ButtonSecondary type="button" onClick={() => void remove()}>
            {ui["account.remove.yes"]}
          </ButtonSecondary>
          <ButtonSecondary type="button" onClick={close}>
            {ui["account.logout.cancel"]}
          </ButtonSecondary>
        </div>
      )}

      {panel === "none" && (
        <>
          {account.state === "account" && account.expired && (
            <ButtonSecondary type="button" onClick={() => setPanel("signin")}>
              {ui["account.signin.again"]}
            </ButtonSecondary>
          )}
          {(account.state === "none" || account.state === "pending" || account.state === "signed-out") && (
            <ButtonSecondary type="button" onClick={() => setPanel("signin")}>
              {ui["account.signin.open"]}
            </ButtonSecondary>
          )}
          {account.state === "account" && (
            <ButtonSecondary type="button" onClick={() => setPanel("logout")}>
              {ui["account.logout.open"]}
            </ButtonSecondary>
          )}
          {account.state === "signed-out" && (
            <ButtonSecondary type="button" onClick={() => setPanel("remove")}>
              {ui["account.remove.open"]}
            </ButtonSecondary>
          )}
        </>
      )}
    </RpgBox>
  );
}
