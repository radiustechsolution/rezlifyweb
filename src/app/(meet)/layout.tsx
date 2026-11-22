import { headers } from "next/headers";
import { MeetHeader } from "@/components/meetings/MeetHeader";
import { NavLoader } from "@/components/layout/NavLoader";
import { GoogleOneTap } from "@/components/auth/GoogleOneTap";
import { cleanHost, MAIN_ORIGIN, MEET_HOST } from "@/lib/meet-host";

/**
 * Meetings get their own simple frame: logo, "Meet" and your photo.
 * No marketplace search, categories, footer or tab bar.
 * On meet.rezlify.com the links back to the marketplace point at rezlify.com.
 */
export default async function MeetLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const onMeet = cleanHost((await headers()).get("host")) === MEET_HOST;
  const site = onMeet ? MAIN_ORIGIN : "";

  return (
    <>
      <MeetHeader site={site} homeHref={onMeet ? "/" : "/meet"} />
      <main>{children}</main>
      <NavLoader />
      {/* Not signed in: Google's 'Continue as' box in the corner */}
      <GoogleOneTap />
    </>
  );
}
