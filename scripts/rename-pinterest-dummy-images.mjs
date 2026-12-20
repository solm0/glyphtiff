import { readdir, rename } from "node:fs/promises";
import path from "node:path";

const directory = path.resolve("pinterest-dream-ingredients/webp");
const groups = [
  ["Cyrillic", 220],
  ["Latin", 132],
  ["Hangul", 88],
];

const files = (await readdir(directory))
  .filter((file) => file.endsWith(".webp"))
  .sort();

if (files.length !== groups.reduce((sum, [, count]) => sum + count, 0)) {
  throw new Error(`Expected 440 WebP files, found ${files.length}.`);
}

// A deterministic shuffle gives repeatable, unique dates across 2019–2022.
let state = 0x6d2b79f5;
const random = () => {
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let value = Math.imul(state ^ (state >>> 15), 1 | state);
  value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};

const start = Date.UTC(2019, 0, 1);
const dates = Array.from({ length: 1461 }, (_, index) => index);
for (let index = dates.length - 1; index > 0; index -= 1) {
  const swapIndex = Math.floor(random() * (index + 1));
  [dates[index], dates[swapIndex]] = [dates[swapIndex], dates[index]];
}

const mappings = [];
let fileIndex = 0;
let dateIndex = 0;
for (const [category, count] of groups) {
  for (let index = 0; index < count; index += 1) {
    const date = new Date(start + dates[dateIndex++] * 86_400_000)
      .toISOString()
      .slice(0, 10)
      .replace("-", "-")
      .replace(/-(\d{2})-(\d{2})$/, "-$1$2");
    mappings.push({
      from: files[fileIndex++],
      to: `${category}_${date}_제목.webp`,
    });
  }
}

for (const [index, { from }] of mappings.entries()) {
  await rename(path.join(directory, from), path.join(directory, `.renaming-${index}.webp`));
}
for (const [index, { to }] of mappings.entries()) {
  await rename(path.join(directory, `.renaming-${index}.webp`), path.join(directory, to));
}

console.log(JSON.stringify({ directory, counts: Object.fromEntries(groups) }, null, 2));
