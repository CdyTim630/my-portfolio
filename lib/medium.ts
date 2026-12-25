import { isSafeHttpUrl } from "./validation";

/** Medium no longer issues API tokens, so cross-posting goes through its import page. */
export const mediumImportUrl = "https://medium.com/p/import";

/** Accepts a published story link; rejects the import page and editor links readers cannot open. */
export function isMediumStoryUrl(value: unknown): value is string {
  if (!isSafeHttpUrl(value)) return false;
  const { protocol, hostname, pathname } = new URL(value);
  if (protocol !== "https:") return false;
  if (hostname !== "medium.com" && !hostname.endsWith(".medium.com")) return false;
  return pathname !== "/" && !/^\/(p\/import|new-story)\/?$/.test(pathname) && !/\/edit\/?$/.test(pathname);
}

/** Serializes a rendered article for pasting elsewhere, where relative URLs would break. */
export function toPortableHtml(article: HTMLElement, baseUrl: string): string {
  const copy = article.cloneNode(true) as HTMLElement;
  for (const [selector, attribute] of [["a[href]", "href"], ["img[src]", "src"]]) {
    for (const element of copy.querySelectorAll(selector)) {
      try {
        element.setAttribute(attribute, new URL(element.getAttribute(attribute)!, baseUrl).href);
      } catch {
        /* Keep an unparseable URL as written rather than blocking the copy. */
      }
    }
  }
  return copy.innerHTML;
}
