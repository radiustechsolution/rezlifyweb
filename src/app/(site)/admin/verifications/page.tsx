import { redirect } from "next/navigation";

/** Moved to the admin app. */
export default function AdminVerificationsPage() {
  redirect(`${process.env.NEXT_PUBLIC_ADMIN_URL ?? "https://radiustechdash.rezlify.com"}/verifications`);
}
