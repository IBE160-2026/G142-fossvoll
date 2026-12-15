"use client";

import { useRouter } from "next/navigation";
import ui from "@content/ui.nb.json";
import { useAccount } from "@/data/account";
import { SignInForm } from "./SignInForm";
import { StandaloneScreen } from "./StandaloneScreen";

/**
 * `/logg-inn`: the sign-in form on its own, where a password reset leads. It works on a fresh
 * phone too; Hjem then sends an unfinished onboarding where it belongs.
 */
export function SignInView() {
  const router = useRouter();
  const account = useAccount();
  return (
    <StandaloneScreen title={ui["screen.signin.title"]}>
      {account.state !== "loading" && (
        <SignInForm initialEmail={"email" in account ? account.email : ""} onSignedIn={() => router.replace("/")} />
      )}
    </StandaloneScreen>
  );
}
