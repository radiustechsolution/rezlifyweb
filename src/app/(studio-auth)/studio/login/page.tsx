import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Sign in to Rezlify Studio",
  robots: { index: false, follow: false },
};

export default function StudioLoginPage() {
  return (
    <Suspense>
      <AuthForm studio />
    </Suspense>
  );
}
