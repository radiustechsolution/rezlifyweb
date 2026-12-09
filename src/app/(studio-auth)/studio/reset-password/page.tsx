import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/PasswordReset";

export const metadata: Metadata = {
  title: "Choose a new password | Rezlify Studio",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
