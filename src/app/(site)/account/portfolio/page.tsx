import type { Metadata } from "next";
import { PortfolioManager } from "@/components/portfolio/PortfolioManager";

export const metadata: Metadata = {
  title: "Your portfolio",
  robots: { index: false, follow: false },
};

export default function PortfolioPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <PortfolioManager />
    </div>
  );
}
