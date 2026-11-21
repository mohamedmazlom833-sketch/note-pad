/**
 * Next.js standalone builds do not copy static assets or `public/` into the
 * standalone folder, and its node_modules can contain symlinks that break
 * Windows packaging. This script produces a clean, dereferenced copy for the
 * Electron shell and the installer.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");
const release = path.join(root, ".next", "standalone-app");

function copy(from, to, dereference = false) {
  if (!fs.existsSync(from)) {
    console.warn(`[standalone] skipped missing ${path.relative(root, from)}`);
    return;
  }
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true, force: true, dereference });
  console.log(`[standalone] copied ${path.relative(root, from)}`);
}

copy(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
copy(path.join(root, "public"), path.join(standalone, "public"));

fs.rmSync(release, { recursive: true, force: true });
copy(standalone, release, true);
console.log("[standalone] release folder ready at .next/standalone-app");
