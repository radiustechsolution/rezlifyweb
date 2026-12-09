import { BuilderLoading } from "@/components/website/builder/BuilderLoading";

/** Orders, enquiries, earnings and products: the same loader as the builder, so moving between them feels like one place. */
export default function Loading() {
  return <BuilderLoading label="Loading…" />;
}
