import type { Metadata } from "next";
import { ReportWebsiteForm } from "@/components/hosting/ReportWebsiteForm";

export const metadata: Metadata = {
  title: "Report a website",
  description: "Tell us about a website on sites.rezlify.com that looks like a scam or breaks the rules.",
};

export default function ReportWebsitePage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.03em]">Report a website</h1>
      <p className="m-0 mt-2 text-muted">Tell us if a website on sites.rezlify.com looks like a scam, copies another business or asks for details it should not.</p>
      <ReportWebsiteForm />
    </div>
  );
}
