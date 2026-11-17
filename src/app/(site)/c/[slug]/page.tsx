import { permanentRedirect } from "next/navigation";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Category links open the search page filtered to that category.
 * The redirect is permanent, so Google treats /search?category=… as the real address.
 */
export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { brand } = await searchParams;

  const qs = new URLSearchParams({ category: slug });
  if (typeof brand === "string" && brand) qs.set("brand", brand);

  permanentRedirect(`/search?${qs.toString()}`);
}
