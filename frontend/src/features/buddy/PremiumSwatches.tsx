"use client";

import { useRouter } from "next/navigation";
import { Swatch } from "@/features/kit/Swatch";
import { PREMIUM_PATH, premiumName } from "./premium-items";

/**
 * Premium Swatches of one group: each is a text Swatch with the PREMIUM tag that opens the
 * Premium view. They apply nothing and write nothing (no record, no outbox entry).
 */
export function PremiumSwatches({ group, ids }: { group: string; ids: readonly string[] }) {
  const router = useRouter();
  return (
    <>
      {ids.map((id) => (
        <Swatch
          key={id}
          premium
          group={group}
          name={premiumName(id)}
          text={premiumName(id)}
          selected={false}
          onSelect={() => router.push(PREMIUM_PATH)}
        />
      ))}
    </>
  );
}
