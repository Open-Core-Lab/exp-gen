import * as p from "@clack/prompts";
import pc from "picocolors";

type CliErrorOptions = {
  cause?: unknown;
  exitCode?: number;
};

/**
 * Represents a user-facing CLI failure with a stable process exit code.
 */
export class CliError extends Error {
  readonly exitCode: number;

  constructor(message: string, options: CliErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "CliError";
    this.exitCode = options.exitCode ?? 1;
  }
}

function getErrorCode(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("code" in value)) {
    return undefined;
  }

  return typeof value.code === "string" ? value.code : undefined;
}

/**
 * Extracts a readable message from a structured error object.
 */
function getErrorMessage(value: object): string | undefined {
  if ("message" in value && typeof value.message === "string") {
    return value.message;
  }

  return undefined;
}

/**
 * Converts unknown thrown values into concise, actionable CLI text.
 */
export function describeError(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const code = getErrorCode(error);
    const message = getErrorMessage(error);
    const detail = message ? `: ${message}` : "";

    switch (code) {
      case "EACCES":
      case "EPERM":
        return `Permission denied${detail}. Check your access rights and try again.`;
      case "ENOENT":
        return `Required file or directory was not found${detail}. Check the path and try again.`;
      case "ENOTDIR":
        return `A path component is not a directory${detail}. Check the path and try again.`;
      case "EEXIST":
        return `The destination already exists${detail}. Choose another project name or an empty directory.`;
      case "ENOSPC":
        return `There is not enough disk space${detail}. Free up space and try again.`;
      case "EROFS":
        return `The destination is read-only${detail}. Choose a writable location.`;
      default:
        return (
          message ||
          ("name" in error && typeof error.name === "string" && error.name) ||
          "A non-Error value was thrown without a message."
        );
    }
  }

  if (typeof error === "string") {
    return error || "An empty error message was provided.";
  }

  if (error === undefined || error === null) {
    return "No error details were provided.";
  }

  return String(error);
}

/**
 * Adds context to an underlying error so users know which operation failed.
 */
export function withErrorContext(context: string, error: unknown): CliError {
  return new CliError(`${context}: ${describeError(error)}`, { cause: error });
}

/**
 * Displays an error through the same UI library as the rest of the CLI.
 */
export function reportError(error: unknown): void {
  p.log.error(pc.red(`✖ ${describeError(error)}`));
}

let fatalErrorReported = false;

/**
 * Prevents uncaught exceptions and rejected promises from silently ending the process.
 * The guard ensures that only one fatal error is reported per process.
 */
export function installProcessErrorHandlers(): void {
  const handleFatalError = (error: unknown) => {
    if (fatalErrorReported) {
      return;
    }

    fatalErrorReported = true;
    reportError(
      new CliError(
        `The CLI encountered an unexpected error: ${describeError(error)}`,
        {
          cause: error,
        }
      )
    );
    process.exit(1);
  };

  process.on("uncaughtException", handleFatalError);
  process.on("unhandledRejection", handleFatalError);
}
