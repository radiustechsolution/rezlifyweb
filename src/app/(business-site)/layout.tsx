import { storeSerif } from "@/lib/store-font";

/** Business webpages (name.rezlify.com): their own page only, no Rezlify header, footer or tab bar. */
export default function BusinessSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={storeSerif.variable}>{children}</div>;
}
