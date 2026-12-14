"use client";

import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { useAccount } from "@/data/account";
import { RpgBox } from "@/features/kit/RpgBox";

/**
 * Innstillinger → Konto: the account email, or a line saying the account is made when the
 * connection is back (a pending account). Nothing for a device with neither. Sync status,
 * "Logg inn" and "Logg ut" join this section in Stories 6.2–6.4.
 */
export function KontoSection() {
  const account = useAccount();
  if (account.state === "loading" || account.state === "none") return null;
  return (
    <RpgBox as="section" aria-labelledby="konto-title" className="flex flex-col gap-2 px-4 py-3">
      <h2 id="konto-title" className="type-body font-bold">
        {ui["innstillinger.konto.title"]}
      </h2>
      <p>
        {account.state === "account"
          ? format(ui["innstillinger.konto.email"], { email: account.email })
          : ui["innstillinger.konto.pending"]}
      </p>
    </RpgBox>
  );
}
