import { StudioAuthFrame } from "@/components/studio/StudioAuthFrame";

/** Sign in, sign up, password reset and email confirmation for Rezlify Studio, in the Studio's own look. */
export default function StudioAuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <StudioAuthFrame>{children}</StudioAuthFrame>;
}
