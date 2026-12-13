import { spawn } from "child_process";
import * as p from "@clack/prompts";
import pc from "picocolors";
import type { ProjectConfig } from "./type/projectConfig.js";
import { CliError, withErrorContext } from "./errors.js";
import { assertProjectConfig } from "./validation.js";

function getErrorCode(error: unknown): string | undefined {
  const visited = new Set<unknown>();
  let current = error;

  while (
    typeof current === "object" &&
    current !== null &&
    !visited.has(current)
  ) {
    visited.add(current);

    if ("code" in current && typeof current.code === "string") {
      return current.code;
    }

    current = "cause" in current ? current.cause : undefined;
  }

  return undefined;
}

/**
 * Executes a package-manager command and exposes lifecycle progress to the user.
 */
function runCommand(
  command: string,
  args: string[],
  cwd: string,
  spinnerText: string
) {
  return new Promise<void>((resolve, reject) => {
    const spinner = p.spinner();
    spinner.start(spinnerText);

    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(command, args, {
        cwd,
        stdio: "inherit",
        windowsHide: true,
      });
    } catch (error) {
      spinner.stop(`${pc.red("✖")} ${spinnerText} failed.`);
      reject(
        withErrorContext(
          `Unable to start "${command}". Confirm it is installed and available on PATH`,
          error
        )
      );
      return;
    }

    let settled = false;
    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      spinner.stop(`${pc.red("✖")} ${spinnerText} failed.`);
      reject(
        withErrorContext(
          `Unable to start "${command}". Install it or choose another package manager`,
          error
        )
      );
    });

    child.once("close", (code, signal) => {
      if (settled) return;
      settled = true;
      if (code === 0) {
        spinner.stop(`${pc.green("✔")} ${spinnerText} completed.`);
        resolve();
      } else {
        spinner.stop(`${pc.red("✖")} ${spinnerText} failed.`);
        const exitDescription =
          code === null ? `signal ${signal ?? "unknown"}` : `exit code ${code}`;
        reject(
          new CliError(
            `"${command} ${args.join(" ")}" failed with ${exitDescription}. Check the output above and try again.`
          )
        );
      }
    });
  });
}

/**
 * Installs dependencies when requested. Missing package managers and permission
 * failures produce a warning because project files have already been created.
 *
 * @returns Whether dependency installation completed successfully.
 */
export async function installProjectDependencies(
  config: ProjectConfig,
  projectPath: string
): Promise<boolean> {
  assertProjectConfig(config);
  if (!config.install) return false;

  try {
    await runCommand(
      config.packageManager,
      ["install"],
      projectPath,
      `📦 Installing dependencies with ${config.packageManager}...`
    );

    console.log(pc.green("\n✨ All dependencies installed successfully!"));
    return true;
  } catch (error) {
    const errorCode = getErrorCode(error);
    if (
      errorCode === "ENOENT" ||
      errorCode === "EACCES" ||
      errorCode === "EPERM"
    ) {
      p.log.warn(
        pc.yellow(
          `Project created, but "${config.packageManager}" could not be started. Confirm it is installed and available on PATH, then run "${config.packageManager} install" in "${projectPath}".`
        )
      );
      return false;
    }

    throw withErrorContext(
      `Project files were created, but dependency installation failed. Run "${config.packageManager} install" in "${projectPath}" to retry`,
      error
    );
  }
}
