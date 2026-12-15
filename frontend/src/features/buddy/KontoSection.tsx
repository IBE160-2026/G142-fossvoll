"use client";

import { useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useAccount } from "@/data/account";
import { useLastSyncedAt } from "@/data/sync-store";
import { deviceTimeZone } from "@/data/user-settings";
import { DeleteAccountPanel } from "@/features/account/DeleteAccountPanel";
import { DownloadData } from "@/features/account/DownloadData";
import { SignInForm } from "@/features/account/SignInForm";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { clockTime } from "@/rules/clock-time";
import { LogoutPanel, type LogoutStep } from "./LogoutPanel";

type Panel = "none" | "signin" | "delete" | LogoutStep;

/**
 * Innstillinger → Konto. An account shows its email and the sync status ("Synket kl. 14:02",
 * "Venter på nett", or that the login has run out), with "Logg ut". Logging out keeps the data
 * on the phone; removing it is a separate step with its own confirmation, in place. A phone
 * that was logged out shows its email and "Logg inn" (only that account can sign in) and the
 * removal. An account with a working login can "Last ned dataene mine" (a file with everything
 * the server holds, after one sync) and "Slett kontoen" (its own two steps, in place; the phone
 * keeps its data). A pending account says it is made when the connection is
 * back, and any phone without an account can "Logg inn". Nothing here is announced except the
 * outcome of a tap.
 */
export function KontoSection() {
  const account = useAccount();
  const { online } = useConnectivity();
  const syncedAt = useLastSyncedAt();
  const [panel, setPanel] = useState<Panel>("none");
  if (account.state === "loading") return null;

  const close = () => setPanel("none");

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

      {(panel === "logout" || panel === "remove") && (
        <LogoutPanel step={panel} loggedIn={account.state === "account"} onStep={setPanel} onClose={close} />
      )}

      {panel === "delete" && <DeleteAccountPanel onClose={close} />}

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
          {account.state === "account" && !account.expired && <DownloadData />}
          {account.state === "account" && (
            <ButtonSecondary type="button" onClick={() => setPanel("logout")}>
              {ui["account.logout.open"]}
            </ButtonSecondary>
          )}
          {account.state === "account" && !account.expired && (
            <ButtonSecondary type="button" onClick={() => setPanel("delete")}>
              {ui["account.delete.open"]}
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
