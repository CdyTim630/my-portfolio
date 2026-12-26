import type { PublicCategory } from "./public-content";

/** The colours the admin offers for a category; each theme has its own shade of them. */
export const topicColors = [
  "blue", "emerald", "purple", "amber", "rose", "cyan", "pink", "indigo",
] as const;
export type TopicColor = (typeof topicColors)[number];

/** Finds the colour chosen in the admin for a category; without a category there is none. */
export function topicColorOf(categories: PublicCategory[]) {
  return (name: string | null): TopicColor | undefined => {
    if (!name) return undefined;
    const chosen = categories.find((category) => category.name === name)?.color;
    return topicColors.find((color) => color === chosen) ?? "blue";
  };
}
