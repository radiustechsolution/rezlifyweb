import { StudioShell } from "@/components/studio/StudioShell";

/**
 * Rezlify Studio: the home of the website builder, galleries, orders, enquiries and earnings (studio.rezlify.com).
 * It has its own frame: no marketplace header, footer or tab bar. The builder and galleries are full-screen workspaces
 * of their own (see the (builder) group); the pages here sit inside this frame.
 */
export default function StudioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <StudioShell>{children}</StudioShell>;
}
