/** Business websites (name.rezlify.com): their own pages only, with no Rezlify header, footer or tab bar. */
export default function BusinessSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div>{children}</div>;
}
