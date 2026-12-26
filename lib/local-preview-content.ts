import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PublicCategory, PublicExperience, PublicPost } from "./public-content";

export interface LocalPreviewContent {
  posts: PublicPost[];
  categories: PublicCategory[];
  experiences: PublicExperience[];
}

/**
 * A git-ignored copy of the published site's own articles and experiences, so that
 * `next dev` without a database has real text to lay out. Production never reads it.
 */
export async function readLocalPreviewContent(): Promise<LocalPreviewContent | null> {
  if (process.env.NODE_ENV !== "development") return null;
  try {
    const file = join(process.cwd(), ".local-data", "public-content.json");
    return JSON.parse(await readFile(file, "utf8")) as LocalPreviewContent;
  } catch {
    return null;
  }
}
