import { NotFoundView } from "@/components/layout/NotFoundView";

export default function ItemNotFound() {
  return (
    <NotFoundView
      title="This ad is no longer available"
      body="The seller may have sold it or taken it down. Search for something similar below."
    />
  );
}
