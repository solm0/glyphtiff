import { createHash } from "node:crypto";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const sourceDirectory = process.env.IMAGE_SOURCE_PATH;
const outputDirectory = path.resolve("public/gallery");
const manifestPath = path.resolve("public/gallery-manifest.json");
const supportedExtensions = new Set([".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"]);
const concurrency = 8;

if (!sourceDirectory) {
  console.error("IMAGE_SOURCE_PATH is not configured. Gallery preparation stopped.");
  process.exit(1);
}

async function collectImages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectImages(entryPath);
    return supportedExtensions.has(path.extname(entry.name).toLowerCase()) ? [entryPath] : [];
  }));
  return files.flat();
}

const images = (await collectImages(sourceDirectory)).sort();
if (images.length === 0) {
  throw new Error("No supported images were found in IMAGE_SOURCE_PATH.");
}

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

const manifest = new Array(images.length);
let cursor = 0;

async function worker() {
  while (cursor < images.length) {
    const index = cursor++;
    const sourcePath = images[index];
    const hash = createHash("sha256").update(path.relative(sourceDirectory, sourcePath)).digest("hex").slice(0, 12);
    const filename = `${String(index + 1).padStart(3, "0")}-${hash}.webp`;

    await sharp(sourcePath, { animated: false, limitInputPixels: 100_000_000 })
      .rotate()
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toFile(path.join(outputDirectory, filename));

    manifest[index] = {
      url: `/gallery/${filename}`,
      filename: path.basename(sourcePath),
    };
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, images.length) }, worker));
await writeFile(manifestPath, `${JSON.stringify(manifest)}\n`);

console.log(`Prepared ${images.length} optimized gallery images.`);
