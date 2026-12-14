"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useState } from "react";
import { useAccount } from "@/data/account";
import { useLastSyncedAt } from "@/data/sync-store";
import { deviceTimeZone } from "@/data/user-settings";
import { useConnectivity } from "@/features/app/ConnectivityProvider";
import { SignInForm } from "@/features/account/SignInForm";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { RpgBox } from "@/features/kit/RpgBox";
import { clockTime } from "@/rules/clock-time";

/**
 * Innstillinger → Konto: the account email, or a line saying the account is made when the
 * connection is back (a pending account), each with "Logg inn" for an account made elsewhere. An account also
 * shows the sync status, never announced: "Synket kl. 14:02" after a sync, "Venter på nett"
 * while offline or before the first one. "Logg inn" and "Logg ut" join in Stories 6.3–6.4.
 */
export function KontoSection() {
  const account = useAccount();
  const { online } = useConnectivity();
  const syncedAt = useLastSyncedAt();
  const [signingIn, setSigningIn] = useState(false);
  if (account.state === "loading") return null;
  return (
    <RpgBox as="section" aria-labelledby="konto-title" className="flex flex-col gap-2 px-4 py-3">
      <h2 id="konto-title" className="type-body font-bold">
        {ui["innstillinger.konto.title"]}
      </h2>
      {account.state !== "none" && (
        <p>
          {account.state === "account"
            ? format(ui["innstillinger.konto.email"], { email: account.email })
            : ui["innstillinger.konto.pending"]}
        </p>
      )}
      {account.state === "account" && (
        <p className="type-caption">
          {online && syncedAt
            ? format(ui["innstillinger.konto.synced"], { time: clockTime(syncedAt, deviceTimeZone()) })
            : ui["innstillinger.konto.waiting"]}
        </p>
      )}
      {account.state !== "account" &&
        (signingIn ? (
          <SignInForm
            initialEmail={account.state === "pending" ? account.email : ""}
            onCancel={() => setSigningIn(false)}
          />
        ) : (
          <ButtonSecondary type="button" onClick={() => setSigningIn(true)}>
            {ui["account.signin.open"]}
          </ButtonSecondary>
        ))}
    </RpgBox>
  );
}
