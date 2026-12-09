import { BuilderLoading } from "@/components/website/builder/BuilderLoading";

/** Shown at once when moving between parts of the builder, until the next one is ready. */
export default function Loading() {
  return <BuilderLoading label="Opening your website…" />;
}
