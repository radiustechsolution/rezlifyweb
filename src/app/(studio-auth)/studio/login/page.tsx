import type { Metadata } from "next";
import { studioMetadata } from "@/lib/studio-seo";
import { StudioJsonLd } from "@/components/studio/StudioJsonLd";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  ...studioMetadata("/login", "Sign in to Rezlify Studio"),
};

export default function StudioLoginPage() {
  return (
    <Suspense>
      <StudioJsonLd />
      <AuthForm studio />
    </Suspense>
  );
}
