import fs from "fs/promises";
import { CliError, withErrorContext } from "./errors.js";

/**
 * Checks whether an error means that the metadata file is absent.
 */
function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

/**
 * Resolves the application version from the first valid package metadata file.
 * Later candidates are tried when an earlier file does not exist.
 */
export async function resolveAppVersion(candidates: string[]): Promise<string> {
  for (const configPath of candidates) {
    let raw: string;
    try {
      raw = await fs.readFile(configPath, "utf8");
    } catch (error) {
      if (isMissingFile(error)) {
        continue;
      }

      throw withErrorContext(
        `Unable to read application metadata at "${configPath}"`,
        error
      );
    }

    let metadata: unknown;
    try {
      metadata = JSON.parse(raw);
    } catch (error) {
      throw new CliError(
        `Invalid JSON in application metadata "${configPath}". Restore a valid package.json and try again.`,
        { cause: error }
      );
    }

    if (
      typeof metadata !== "object" ||
      metadata === null ||
      !("version" in metadata) ||
      typeof metadata.version !== "string" ||
      metadata.version.trim().length === 0
    ) {
      throw new CliError(
        `Application metadata "${configPath}" is missing a valid version field.`
      );
    }

    return metadata.version;
  }

  throw new CliError(
    `Could not find application metadata. Checked:\n${candidates.map((candidate) => `  - ${candidate}`).join("\n")}`
  );
}
