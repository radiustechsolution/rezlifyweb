import { EmailVerifyBanner } from "@/components/auth/EmailVerifyBanner";
import { CallManager } from "@/components/calls/CallManager";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { NavLoader } from "@/components/layout/NavLoader";

/** Every public page gets the header and footer, plus the call panel (so calls ring and continue on any page). */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Header />
      <EmailVerifyBanner />
      <main>{children}</main>
      {/* Phones get the app-style tab bar instead; the footer's links are on the Account tab. */}
      <div className="hidden md:block">
        <Footer />
      </div>
      <MobileTabBar />
      <CallManager />
      <NavLoader />
    </>
  );
}
