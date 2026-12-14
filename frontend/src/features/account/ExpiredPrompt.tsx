"use client";

import { useEffect } from "react";
import ui from "@content/ui.nb.json";
import { content } from "@/content";
import { dismissExpiredAsk } from "@/data/account";
import { useStatus } from "@/features/kit/StatusRegion";
import { buddyLine } from "@/rules/buddy-line";
import { SignInForm } from "./SignInForm";

const AGAIN_LINE = buddyLine(content.buddyLines, "signin-again") ?? "";

/**
 * The controls under Buddy's question on Hjem when the login has run out: sign in again as the
 * account this phone holds, or "Ikke nå" (remembered, the question does not come back). The
 * question is read out once when it shows.
 */
export function ExpiredPrompt({ email }: { email: string }) {
  const announce = useStatus();
  useEffect(() => {
    announce(AGAIN_LINE);
  }, [announce]);
  return (
    <SignInForm
      lockedEmail={email}
      onCancel={() => void dismissExpiredAsk()}
      cancelLabel={ui["account.signin.later"]}
    />
  );
}
