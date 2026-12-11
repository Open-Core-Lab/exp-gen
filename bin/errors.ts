import * as p from "@clack/prompts";
import pc from "picocolors";

type CliErrorOptions = {
  cause?: unknown;
  exitCode?: number;
};

export class CliError extends Error {
  readonly exitCode: number;

  constructor(message: string, options: CliErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "CliError";
    this.exitCode = options.exitCode ?? 1;
  }
}

function isError(value: unknown): value is Error {
  return value instanceof Error;
}

function getErrorCode(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("code" in value)) {
    return undefined;
  }

  return typeof value.code === "string" ? value.code : undefined;
}

export function describeError(error: unknown): string {
  if (isError(error)) {
    const code = getErrorCode(error);

    switch (code) {
      case "EACCES":
      case "EPERM":
        return `Permission denied: ${error.message}. Check your access rights and try again.`;
      case "ENOENT":
        return `Required file or directory was not found: ${error.message}. Check the path and try again.`;
      case "ENOTDIR":
        return `A path component is not a directory: ${error.message}. Check the path and try again.`;
      case "EEXIST":
        return `The destination already exists: ${error.message}. Choose another project name or an empty directory.`;
      case "ENOSPC":
        return `There is not enough disk space: ${error.message}. Free up space and try again.`;
      case "EROFS":
        return `The destination is read-only: ${error.message}. Choose a writable location.`;
      default:
        return error.message || error.name || "An unexpected error occurred.";
    }
  }

  if (typeof error === "string") {
    return error;
  }

  return "An unexpected error occurred.";
}

export function withErrorContext(context: string, error: unknown): CliError {
  return new CliError(`${context}: ${describeError(error)}`, { cause: error });
}

export function reportError(error: unknown): void {
  p.log.error(pc.red(`✖ ${describeError(error)}`));
}

let fatalErrorReported = false;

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
