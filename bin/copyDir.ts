import fs from "fs-extra";
import path from "path";
import type { ProjectConfig } from "./type/projectConfig.js";
import { CliError, withErrorContext } from "./errors.js";

/**
 * Copies a project template and customizes its package metadata.
 */
async function copyDir(
  src: string,
  dest: string,
  config: ProjectConfig
): Promise<void> {
  try {
    const stats = await fs.stat(src);
    if (!stats.isDirectory()) {
      throw new CliError(`Template source "${src}" is not a directory.`);
    }
  } catch (error) {
    if (error instanceof CliError) {
      throw error;
    }

    throw withErrorContext(`Unable to access template source "${src}"`, error);
  }

  try {
    await fs.ensureDir(dest);
    await fs.copy(src, dest, {
      overwrite: true,
      errorOnExist: false,
    });
  } catch (err) {
    throw withErrorContext(
      `Unable to copy template files from "${src}" to "${dest}"`,
      err
    );
  }

  await updatePackageJson(dest, config.name);
}

/**
 * Replaces the generated package name while leaving all template dependencies
 * and scripts unchanged. When "." is used, the package keeps its template name.
 */
async function updatePackageJson(projectPath: string, projectName: string) {
  const pkgPath = path.join(projectPath, "package.json");

  let pkg: unknown;
  try {
    pkg = await fs.readJson(pkgPath);
  } catch (error) {
    throw withErrorContext(
      `Unable to read the copied package configuration "${pkgPath}"`,
      error
    );
  }

  if (
    typeof pkg !== "object" ||
    pkg === null ||
    Array.isArray(pkg) ||
    !("name" in pkg) ||
    typeof pkg.name !== "string" ||
    pkg.name.trim().length === 0
  ) {
    throw new CliError(
      `The copied package configuration "${pkgPath}" is invalid or missing its name field.`
    );
  }

  if (projectName !== ".") {
    pkg.name = projectName;
  }

  try {
    await fs.writeJson(pkgPath, pkg, { spaces: 2 });
  } catch (error) {
    throw withErrorContext(
      `Unable to update the project package configuration "${pkgPath}"`,
      error
    );
  }
}

export default copyDir;
