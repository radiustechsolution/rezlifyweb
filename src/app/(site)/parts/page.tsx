import type { Metadata } from "next";
import { PartsFinder } from "@/components/vehicles/PartsFinder";

export const metadata: Metadata = {
  title: "Car parts that fit your vehicle",
  description: "Pick your vehicle's make, model and year and see parts that fit it, from sellers across Nigeria.",
};

export default function PartsPage() {
  return (
    <div className="container-x py-5 sm:py-10">
      <PartsFinder />
    </div>
  );
}
