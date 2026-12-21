import { studioShareImage } from "@/components/studio/studio-share-image";

export const alt = "Rezlify Studio: your website, books and shop in one place";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return studioShareImage();
}
