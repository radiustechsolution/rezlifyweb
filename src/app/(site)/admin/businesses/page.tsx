import { redirect } from "next/navigation";

type Props = { searchParams: Promise<{ status?: string }> };

/** Moved to the admin app. */
export default async function AdminBusinessesPage({ searchParams }: Props) {
  const status = (await searchParams).status;
  const admin = process.env.NEXT_PUBLIC_ADMIN_URL ?? "https://radiustechdash.rezlify.com";
  redirect(status === "renewals" ? `${admin}/payments` : `${admin}/businesses${status && /^[a-z]+$/.test(status) ? `?status=${status}` : ""}`);
}
