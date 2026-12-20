import { readdir } from "node:fs/promises";
import path from "node:path";

const markdownExtensions = new Set([".md", ".mdx"]);
const imageExtensions = new Set([".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"]);

async function countFiles(directory: string | undefined, extensions: Set<string>) {
  if (!directory) return 0;

  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const counts = await Promise.all(
      entries.map(async (entry) => {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) return countFiles(entryPath, extensions);
        return extensions.has(path.extname(entry.name).toLowerCase()) ? 1 : 0;
      }),
    );
    return counts.reduce((total, count) => total + count, 0);
  } catch {
    return 0;
  }
}

export async function getLocalSourceSummary() {
  const markdownPath = import.meta.env.MARKDOWN_SOURCE_PATH;
  const imagePath = import.meta.env.IMAGE_SOURCE_PATH;

  return {
    markdownPath,
    imagePath,
    markdownCount: await countFiles(markdownPath, markdownExtensions),
    imageCount: await countFiles(imagePath, imageExtensions),
  };
}
