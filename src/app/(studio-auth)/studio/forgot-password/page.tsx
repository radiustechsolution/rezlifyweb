import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth/PasswordReset";

export const metadata: Metadata = {
  title: "Forgot password | Rezlify Studio",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense>
      <ForgotPasswordForm />
    </Suspense>
  );
}
