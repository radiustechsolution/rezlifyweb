// Puts the in-browser audio compressor's files where the site can serve them (public/vendor/ffmpeg).
// Runs after npm install. If the packages are missing it does nothing, so a build never fails because of it.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "vendor", "ffmpeg");
const files = [
  ["node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js", "ffmpeg-core.js"],
  ["node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm", "ffmpeg-core.wasm"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/index.js", "index.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/classes.js", "classes.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/types.js", "types.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/utils.js", "utils.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js", "worker.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/const.js", "const.js"],
  ["node_modules/@ffmpeg/ffmpeg/dist/esm/errors.js", "errors.js"],
];

if (files.every(([from]) => existsSync(join(root, from)))) {
  mkdirSync(out, { recursive: true });
  for (const [from, to] of files) copyFileSync(join(root, from), join(out, to));
  console.log("ffmpeg files copied to public/vendor/ffmpeg");
} else {
  console.log("ffmpeg packages not installed; skipping copy");
}
