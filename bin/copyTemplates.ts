import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { reportError, withErrorContext } from "./errors.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Copies assets required at runtime into the compiled dist directory.
 */
async function copyAssets(): Promise<void> {
  const rootDir = path.resolve(__dirname, "..");
  const distDir = path.resolve(rootDir, "dist");

  const filesToCopy = [
    { src: "src/templates", dest: "src/templates" },
    { src: ".gitignore", dest: ".gitignore" },
    { src: "LICENSE", dest: "LICENSE" },
    { src: "README.md", dest: "README.md" },
    { src: "package-config/package.json", dest: "package.json" },
    { src: "bin/assets", dest: "bin/assets" },
  ];

  // Copy each asset separately so a failure identifies the exact source/destination pair.
  for (const file of filesToCopy) {
    const srcPath = path.resolve(rootDir, file.src);
    const destPath = path.resolve(distDir, file.dest);

    try {
      await fs.stat(srcPath);
      await fs.copy(srcPath, destPath);
    } catch (error) {
      throw withErrorContext(
        `Unable to copy required build asset "${file.src}" to "${destPath}"`,
        error
      );
    }

    console.log(`✅ ${file.src} copied to dist/${file.dest}`);
  }

  console.log("\n✨ Build assets finalized!");
}

copyAssets().catch((error: unknown) => {
  reportError(error);
  process.exitCode = 1;
});
