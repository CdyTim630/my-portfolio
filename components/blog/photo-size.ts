import { unstable_cache } from "next/cache";
import type { Photo } from "./article";

/** Only files the CMS uploaded to its own storage are looked at. */
const stored = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//;

/** A PNG states its size in its first 24 bytes. An uploaded file never changes. */
const readSize = unstable_cache(
  async (src: string) => {
    const response = await fetch(src, {
      headers: { Range: "bytes=0-23" },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
      redirect: "error",
    });
    const reader = response.body?.getReader();
    let bytes = Buffer.alloc(0);
    while (reader && bytes.length < 24) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes = Buffer.concat([bytes, value]);
    }
    await reader?.cancel();
    // Thrown, so that a failed look is not remembered.
    if (!response.ok) throw new Error(`Photo responded with ${response.status}`);
    if (bytes.length < 24 || bytes.toString("latin1", 1, 4) !== "PNG") return null;
    const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    return width && height ? { width, height } : null;
  },
  ["blog-photo-size"],
);

/** Tells photos how large they are where that can be known; the rest learn it as they load. */
export async function withSizes(photos: Photo[]) {
  await Promise.all(
    photos.map(async (photo) => {
      if (!stored.test(photo.src)) return;
      const size = await readSize(photo.src).catch(() => null);
      if (size) Object.assign(photo, size);
    }),
  );
}
