import { CliError } from "./errors.js";
import type { ProjectConfig } from "./type/projectConfig.js";

const languages = ["js", "ts"] as const;
const databases = ["mongodb", "mysql", "sqlite", "postgresql", "none"] as const;
const packageManagers = ["npm", "pnpm", "yarn", "bun"] as const;
const orms = ["mongoose", "prisma"] as const;

/**
 * Validates an interactive project name and returns a user-facing error.
 * A valid name also satisfies the package-name and filesystem constraints used here.
 */
export function validateProjectName(name: unknown): string | undefined {
  if (typeof name !== "string" || !name.trim()) {
    return "Project name is required.";
  }

  if (name === ".") {
    return undefined;
  }

  if (name.length > 214) {
    return "Project name must be 214 characters or fewer.";
  }

  if (
    name.startsWith(".") ||
    name.startsWith("_") ||
    name.endsWith(".") ||
    name === "node_modules" ||
    name === "favicon.ico"
  ) {
    return "Project name must not start with a dot or underscore, end with a dot, or use a reserved name.";
  }

  if (!/^[a-z0-9][a-z0-9._-]*$/.test(name) || name.includes("..")) {
    return "Use lowercase letters, numbers, dots, underscores, or hyphens; do not include spaces or path separators.";
  }

  return undefined;
}

/**
 * Parses the small set of supported CLI arguments.
 */
export function parseCliArguments(args: string[]): "help" | "run" {
  if (args.length === 0) {
    return "run";
  }

  const unsupportedArgument = args.find(
    (argument) => argument !== "--help" && argument !== "-h"
  );

  if (unsupportedArgument) {
    throw new CliError(
      `Unsupported argument "${unsupportedArgument}". Run "exp --help" to see supported options.`
    );
  }

  if (args.length === 1) {
    return "help";
  }

  throw new CliError(
    'The help option can only be supplied once. Run "exp --help" to see supported options.'
  );
}

/**
 * Performs runtime validation for project configurations assembled before scaffolding.
 * The assertion narrows unknown input to ProjectConfig for downstream modules.
 */
export function assertProjectConfig(
  config: unknown
): asserts config is ProjectConfig {
  if (typeof config !== "object" || config === null) {
    throw new CliError("Invalid project configuration: expected an object.");
  }

  const value = config as Partial<ProjectConfig>;
  const nameError =
    typeof value.name === "string"
      ? validateProjectName(value.name)
      : "Project name is required.";

  if (nameError) {
    throw new CliError(`Invalid project configuration: ${nameError}`);
  }

  if (!languages.includes(value.language as (typeof languages)[number])) {
    throw new CliError(
      `Unsupported language "${String(value.language)}". Choose "js" or "ts".`
    );
  }

  if (!databases.includes(value.db as (typeof databases)[number])) {
    throw new CliError(
      `Unsupported database "${String(value.db)}". Choose MongoDB, MySQL, SQLite, PostgreSQL, or none.`
    );
  }

  if (
    !packageManagers.includes(
      value.packageManager as (typeof packageManagers)[number]
    )
  ) {
    throw new CliError(
      `Unsupported package manager "${String(value.packageManager)}". Choose npm, pnpm, yarn, or bun.`
    );
  }

  if (typeof value.install !== "boolean") {
    throw new CliError(
      "Invalid project configuration: dependency installation choice must be true or false."
    );
  }

  if (value.orm !== undefined && !orms.includes(value.orm)) {
    throw new CliError(
      `Unsupported ORM "${String(value.orm)}". Choose Mongoose or Prisma.`
    );
  }

  if (
    value.orm === "mongoose" &&
    (value.db !== "mongodb" || value.language !== "js")
  ) {
    throw new CliError(
      "Mongoose is available only for JavaScript MongoDB projects."
    );
  }

  if (
    value.orm === "prisma" &&
    value.db !== "none" &&
    (value.language !== "js" || value.db !== "mongodb")
  ) {
    throw new CliError(
      "Prisma is available for JavaScript MongoDB projects and JavaScript or TypeScript projects without a configured database."
    );
  }
}
