#!/usr/bin/env node

import * as p from "@clack/prompts";
import pc from "picocolors";
import logSymbols from "log-symbols";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import type { ProjectConfig } from "./type/projectConfig.js";
import scaffoldProject from "./scaffoldProject.js";
import { runRegexSimulator } from "./regexSimulator.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolve application version from package metadata.
 */
async function getAppVersion(): Promise<string> {
  const candidates = [
    path.resolve(__dirname, "../package-config/package.json"),
    path.resolve(__dirname, "../package.json"),
  ];

  for (const configPath of candidates) {
    try {
      const raw = await fs.readFile(configPath, "utf8");
      const json = JSON.parse(raw);

      if (json?.version) {
        return json.version;
      }
    } catch {
      // Try the next package.json file.
    }
  }

  throw new Error("Unable to resolve app version from package metadata.");
}

/**
 * Safely handle Clack prompt cancellation.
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
 * Main application.
 */
async function main(): Promise<void> {
  console.clear();

  const appVersion = await getAppVersion();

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
      validate: (value) => {
        if (!value) {
          return "Project name is required";
        }

        if (value.includes(" ")) {
          return "Spaces are not allowed in project names";
        }
      },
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

  await scaffoldProject(project);

  spinner.stop(
    `${logSymbols.success} Project ${pc.cyan(
      project.name
    )} created successfully!`
  );

  // Display configuration summary.
  p.note(
    `${pc.bold("Project:")} ${pc.cyan(project.name)}
${pc.bold("Language:")} ${langLabel}
${pc.bold("Database:")} ${pc.green(project.db)}
${project.orm ? `${pc.bold("ORM:")} ${pc.cyan(project.orm)}\n` : ""}
${pc.bold("Package manager:")} ${pc.magenta(project.packageManager)}
${pc.bold("Install deps:")} ${project.install ? "Yes" : "No"}`,
    "Configuration Summary"
  );

  // Display next steps.
  p.outro(
    `${pc.bold("Next steps")}
${pc.cyan(`cd ${project.name}`)}
${
  project.install
    ? pc.cyan(`${project.packageManager} run dev`)
    : pc.cyan(
        `${project.packageManager} install && ${project.packageManager} run dev`
      )
}

${pc.green("Happy coding! 🚀")}`
  );
}

// Start application.
main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);

  p.cancel(pc.red(`Error: ${message}`));

  process.exit(1);
});
