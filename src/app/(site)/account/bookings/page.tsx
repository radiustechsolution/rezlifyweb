import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountBookings } from "@/components/bookings/AccountBookings";

export const metadata: Metadata = {
  title: "Bookings",
  robots: { index: false, follow: false },
};

export default function BookingsPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Bookings</h1>
      <Suspense fallback={null}>
        <AccountBookings />
      </Suspense>
    </div>
  );
}
