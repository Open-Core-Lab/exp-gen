import pc from "picocolors";
import fs from "fs-extra";
import path from "path";
import type { ProjectConfig } from "./type/projectConfig.js";
import copyDir from "./copyDir.js";
import { installProjectDependencies } from "./installDependencies.js";
import { fileURLToPath } from "url";
import { CliError, withErrorContext } from "./errors.js";
import { assertProjectConfig } from "./validation.js";

// Resolve __dirname explicitly because this module uses ECMAScript modules.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Creates a project directory, copies the matching template, and optionally
 * installs dependencies using the selected package manager.
 *
 * @returns Whether dependency installation completed successfully.
 */
async function scaffoldProject(config: ProjectConfig): Promise<boolean> {
  assertProjectConfig(config);

  let cwd: string;
  try {
    cwd = process.cwd();
  } catch (error) {
    throw withErrorContext(
      "Unable to determine the current working directory",
      error
    );
  }

  const isCurrentDir = config.name === ".";
  const projectPath = isCurrentDir ? cwd : path.resolve(cwd, config.name);

  let projectExists = true;
  try {
    const stats = await fs.stat(projectPath);
    if (!stats.isDirectory()) {
      throw new CliError(
        `Cannot create project in "${projectPath}": the path exists and is not a directory.`
      );
    }
  } catch (error) {
    if (error instanceof CliError) {
      throw error;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      projectExists = false;
    } else {
      throw withErrorContext(
        `Unable to inspect project directory "${projectPath}"`,
        error
      );
    }
  }

  if (projectExists) {
    let files: string[];
    try {
      files = await fs.readdir(projectPath);
    } catch (error) {
      throw withErrorContext(
        `Unable to read project directory "${projectPath}"`,
        error
      );
    }

    if (files.length > 0) {
      const directoryDescription = isCurrentDir
        ? "The current directory is not empty. Run the generator in an empty directory or choose a new project name."
        : `Directory "${config.name}" is not empty. Choose another project name or an empty directory.`;
      throw new CliError(directoryDescription);
    }
  }

  // Resolve the template variant selected by the language, database, and ORM.
  const templatePath = path.join(
    __dirname,
    "../src/templates",
    config.orm === "prisma" ? "prisma" : "",
    config.language,
    config.db
  );

  try {
    const templateStats = await fs.stat(templatePath);
    if (!templateStats.isDirectory()) {
      throw new CliError(
        `Template path "${templatePath}" exists but is not a directory.`
      );
    }
  } catch (error) {
    if (error instanceof CliError) {
      throw error;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      throw new CliError(
        `Template not found for ${config.language}/${config.db}${config.orm ? ` (${config.orm})` : ""}. Reinstall exp-gen or choose a supported template.`,
        { cause: error }
      );
    }

    throw withErrorContext(
      `Unable to access template "${templatePath}"`,
      error
    );
  }

  if (!projectExists) {
    try {
      await fs.mkdir(projectPath);
    } catch (error) {
      throw withErrorContext(
        `Unable to create project directory "${projectPath}"`,
        error
      );
    }
  }

  console.log(pc.dim(`\n📁 Creating project in: ${projectPath}`));

  // Copy the complete template before any package installation is attempted.
  try {
    await copyDir(templatePath, projectPath, config);
  } catch (error) {
    throw withErrorContext(
      `Project generation failed in "${projectPath}". The directory may contain partial files; inspect it before retrying`,
      error
    );
  }

  // Install dependencies after the template files have been created.
  const dependenciesInstalled = await installProjectDependencies(
    config,
    projectPath
  );

  console.log(pc.green("\n✔ Project scaffolded successfully!\n"));
  return dependenciesInstalled;
}

export default scaffoldProject;
