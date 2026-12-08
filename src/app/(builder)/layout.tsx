import { NavLoader } from "@/components/layout/NavLoader";

/**
 * The website builder is a full-screen workspace: no marketplace header, footer or tab bar,
 * so the whole screen is the builder and there is only one button back out.
 */
export default function BuilderLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <main>{children}</main>
      <NavLoader />
    </>
  );
}
