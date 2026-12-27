import { TeamBanner } from "@/components/studio/TeamBanner";

/**
 * The website builder is a full-screen workspace: no marketplace header, footer or tab bar,
 * so the whole screen is the builder and there is only one button back out.
 * While a part of it opens, loading.tsx (and the builder's own screens) show the blurred loader.
 */
export default function BuilderLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main>
      {children}
      <TeamBanner floating />
    </main>
  );
}
