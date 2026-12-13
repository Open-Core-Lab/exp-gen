#!/usr/bin/env node

import * as p from "@clack/prompts";
import pc from "picocolors";
import logSymbols from "log-symbols";
import path from "path";
import { fileURLToPath } from "url";

import type { ProjectConfig } from "./type/projectConfig.js";
import scaffoldProject from "./scaffoldProject.js";
import { runRegexSimulator } from "./regexSimulator.js";
import {
  CliError,
  installProcessErrorHandlers,
  reportError,
} from "./errors.js";
import { parseCliArguments, validateProjectName } from "./validation.js";
import { resolveAppVersion } from "./packageMetadata.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Runs a Clack prompt and converts its cancellation signal into a clean CLI exit.
 *
 * @param value A promise returned by a Clack prompt.
 * @returns The user's prompt value.
 */
async function safePrompt<T>(value: Promise<T | symbol>): Promise<T> {
  const result = await value;

  if (p.isCancel(result)) {
    p.cancel(pc.red("Operation cancelled."));
    process.exit(0);
  }

  return result as T;
}

/**
 * Coordinates the CLI flow, gathers project options, and starts scaffolding.
 */
async function main(): Promise<void> {
  const command = parseCliArguments(process.argv.slice(2));
  if (command === "help") {
    console.log(
      `${pc.bold("Usage:")} exp [--help]\n\n` +
        "Start the interactive project generator, or use --help to display this message."
    );
    return;
  }

  console.clear();

  const appVersion = await resolveAppVersion([
    path.resolve(__dirname, "../package-config/package.json"),
    path.resolve(__dirname, "../package.json"),
  ]);

  p.intro(
    `${pc.bgCyan(pc.black(" EXPRESS GENERATOR "))} ${pc.dim(
      `v${appVersion}`
    )}\n${pc.dim("Scaffold your Express API in seconds 🚀")}`
  );

  // Choose scaffold or regex simulator.
  const action = await safePrompt<"scaffold" | "regex">(
    p.select({
      message: "What would you like to do?\n",
      options: [
        {
          value: "scaffold",
          label: "🚀 Scaffold a new Express API",
        },
        {
          value: "regex",
          label: "🔬 Run Regex Simulator",
        },
      ],
    })
  );

  // Run regex simulator.
  if (action === "regex") {
    await runRegexSimulator();
    return;
  }

  // Collect project name.
  const name = await safePrompt<string>(
    p.text({
      message: "Project name",
      placeholder: "my-express-api",
      validate: validateProjectName,
    })
  );

  // Select programming language.
  const language = await safePrompt<ProjectConfig["language"]>(
    p.select({
      message: "Choose language",
      initialValue: "ts",
      options: [
        {
          value: "ts",
          label: pc.blue("TypeScript"),
          hint: pc.dim("Recommended"),
        },
        {
          value: "js",
          label: pc.yellow("JavaScript"),
          hint: pc.dim("Lightweight & fast setup"),
        },
      ],
    })
  );

  // Select database.
  const db = await safePrompt<ProjectConfig["db"]>(
    p.select({
      message: "Select database",
      options: [
        {
          value: "mongodb",
          label: pc.green("MongoDB"),
          hint: "via Mongoose (Available)",
        },
        {
          value: "postgresql",
          label: pc.green("PostgreSQL"),
          hint: "via PostgreSQL (Available)",
        },
        {
          value: "mysql",
          label: pc.yellow("MySQL"),
          hint: pc.dim("via MySQL (Available)"),
        },
        {
          value: "sqlite",
          label: pc.gray("SQLite"),
          hint: pc.dim("via SQLite (Available)"),
        },
        {
          value: "none",
          label: pc.dim("None"),
          hint: "Skip database setup",
        },
      ],
    })
  );

  // Select the MongoDB ORM when applicable.
  let orm: ProjectConfig["orm"];
  if (db === "mongodb" && language === "js") {
    orm = await safePrompt<ProjectConfig["orm"]>(
      p.select({
        message: "Select MongoDB ORM",
        initialValue: "mongoose",
        options: [
          {
            value: "mongoose",
            label: pc.green("Mongoose"),
            hint: "Document models",
          },
          {
            value: "prisma",
            label: pc.blue("Prisma"),
            hint: "Prisma ORM",
          },
        ],
      })
    );
  }

  if (db === "none") {
    const includePrisma = await safePrompt<boolean>(
      p.confirm({
        message: "Include Prisma tooling for a future database setup?",
        initialValue: false,
      })
    );
    if (includePrisma) {
      orm = "prisma";
    }
  }

  // Select a package manager for dependency installation and run commands.
  const packageManager = await safePrompt<ProjectConfig["packageManager"]>(
    p.select({
      message: "Choose package manager",
      initialValue: "npm",
      options: [
        { value: "npm", label: pc.red("npm") },
        { value: "pnpm", label: pc.yellow("pnpm") },
        { value: "yarn", label: pc.blue("Yarn") },
        { value: "bun", label: pc.magenta("Bun") },
      ],
    })
  );

  // Confirm dependency installation.
  const install = await safePrompt<boolean>(
    p.confirm({
      message: `Install dependencies using ${pc.magenta(packageManager)}?`,
      initialValue: true,
    })
  );

  // Build project configuration.
  const project: ProjectConfig = {
    name,
    language,
    db,
    orm,
    packageManager,
    install,
  };

  // Check unsupported databases.
  const comingSoonDBs: ProjectConfig["db"][] = [];

  if (comingSoonDBs.includes(project.db)) {
    p.cancel(
      pc.yellow(
        `🚧 ${project.db.toUpperCase()} support is coming soon!\n\n` +
          pc.dim(
            "Currently only MongoDB, MySQL, SQLite and PostgreSQL (only for JS projects) are supported.\n"
          ) +
          pc.dim("Stay tuned for future updates 🚀")
      )
    );

    process.exit(0);
  }

  // Language label.
  const langLabel =
    project.language === "ts" ? pc.blue("TypeScript") : pc.yellow("JavaScript");

  // Create project.
  const spinner = p.spinner();

  spinner.start("Creating your project...");

  let dependenciesInstalled: boolean;
  try {
    dependenciesInstalled = await scaffoldProject(project);
    spinner.stop(
      `${logSymbols.success} Project ${pc.cyan(
        project.name
      )} created successfully!`
    );
  } catch (error) {
    spinner.stop(`${pc.red("✖")} Project creation failed.`);
    throw error;
  }

  // Display configuration summary.
  p.note(
    `${pc.bold("Project:")} ${pc.cyan(project.name)}
${pc.bold("Language:")} ${langLabel}
${pc.bold("Database:")} ${pc.green(project.db)}
${project.orm ? `${pc.bold("ORM:")} ${pc.cyan(project.orm)}\n` : ""}
${pc.bold("Package manager:")} ${pc.magenta(project.packageManager)}
${pc.bold("Install deps:")} ${
      !project.install
        ? "No"
        : dependenciesInstalled
          ? "Yes"
          : "Not installed (package manager unavailable)"
    }`,
    "Configuration Summary"
  );

  // Display next steps.
  p.outro(
    `${pc.bold("Next steps")}
${pc.cyan(`cd ${project.name}`)}
${
  dependenciesInstalled
    ? pc.cyan(`${project.packageManager} run dev`)
    : pc.cyan(
        `${project.packageManager} install && ${project.packageManager} run dev`
      )
}

${pc.green("Happy coding! 🚀")}`
  );
}

// Register global process handlers before starting the interactive application.
installProcessErrorHandlers();

main().catch((err: unknown) => {
  reportError(err);
  process.exitCode = err instanceof CliError ? err.exitCode : 1;
});
