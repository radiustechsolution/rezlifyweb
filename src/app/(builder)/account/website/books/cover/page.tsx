import { redirect } from "next/navigation";

/** The cover designer now lives inside each book, so its own page sends people to their books. */
export default function WebsiteBookCoverPage() {
  redirect("/account/website/books");
}
