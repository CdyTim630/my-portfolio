const path = "/storage/v1/object/public/";

/** The site's own storage host. Local previews have no CMS settings, so any project will do there. */
export const cmsImageHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname;
  } catch {
    return process.env.NODE_ENV === "development" ? "*.supabase.co" : null;
  }
})();

export const cmsImagePath = `${path}**`;

/** Whether the image server may resize this picture. Any other address is shown as it is. */
export function isResizable(src: string) {
  if (!cmsImageHost) return false;
  try {
    const { protocol, hostname, pathname } = new URL(src);
    const known = cmsImageHost.startsWith("*")
      ? hostname.endsWith(cmsImageHost.slice(1))
      : hostname === cmsImageHost;
    return protocol === "https:" && known && pathname.startsWith(path);
  } catch {
    return false;
  }
}
