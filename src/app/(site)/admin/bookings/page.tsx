import { redirect } from "next/navigation";
import { adminUrl } from "@/lib/site";

/** Moved to the admin app. */
export default function AdminBookingsPage() {
  redirect(`${adminUrl}/bookings`);
}
