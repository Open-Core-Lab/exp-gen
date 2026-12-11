import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import copyDir from "../dist/bin/copyDir.js";
import { describeError } from "../dist/bin/errors.js";
import { installProjectDependencies } from "../dist/bin/installDependencies.js";
import { resolveAppVersion } from "../dist/bin/packageMetadata.js";
import {
  assertProjectConfig,
  parseCliArguments,
  validateProjectName,
} from "../dist/bin/validation.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporaryDirectories = [];

async function createTemporaryDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "exp-gen-test-"));
  temporaryDirectories.push(directory);
  return directory;
}

test.after(async () => {
  await Promise.all(
    temporaryDirectories.map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
});

test("validates project names and permits the current directory", () => {
  assert.equal(validateProjectName(undefined), "Project name is required.");
  assert.equal(validateProjectName(null), "Project name is required.");
  assert.equal(validateProjectName(""), "Project name is required.");
  assert.equal(validateProjectName("my-api_2"), undefined);
  assert.equal(validateProjectName("."), undefined);
  assert.match(validateProjectName("Bad Name"), /lowercase|spaces/i);
  assert.match(
    validateProjectName("../outside"),
    /dot|lowercase|path separators/i
  );
  assert.match(validateProjectName("node_modules"), /reserved name/i);
});

test("validates supported CLI arguments", () => {
  assert.equal(parseCliArguments([]), "run");
  assert.equal(parseCliArguments(["--help"]), "help");
  assert.throws(() => parseCliArguments(["--help", "--help"]), {
    message: /only be supplied once/,
  });
  assert.throws(() => parseCliArguments(["--unknown"]), {
    message: /Unsupported argument "--unknown"/,
  });
  assert.throws(() => parseCliArguments(["--help", "--unknown"]), {
    message: /Unsupported argument "--unknown"/,
  });
});

test("rejects unsupported project configuration options", () => {
  const config = {
    name: "valid-project",
    language: "js",
    db: "mongodb",
    packageManager: "npm",
    install: false,
  };
  assert.doesNotThrow(() => assertProjectConfig(config));
  assert.throws(
    () => assertProjectConfig({ ...config, packageManager: "invalid" }),
    { message: /Unsupported package manager/ }
  );
  assert.throws(
    () => assertProjectConfig({ ...config, orm: "prisma", language: "ts" }),
    { message: /Prisma is available for JavaScript MongoDB/ }
  );
  assert.doesNotThrow(() =>
    assertProjectConfig({ ...config, db: "none", orm: "prisma" })
  );
  assert.throws(
    () => assertProjectConfig({ ...config, db: "mysql", orm: "prisma" }),
    { message: /Prisma is available for JavaScript MongoDB/ }
  );
  assert.throws(() => assertProjectConfig({ ...config, name: "../outside" }), {
    message: /Invalid project configuration/,
  });
});

test("validates config before starting dependency installation", async () => {
  const config = {
    name: "valid-project",
    language: "js",
    db: "mongodb",
    packageManager: "missing-manager",
    install: true,
  };

  await assert.rejects(installProjectDependencies(config, os.tmpdir()), {
    message: /Unsupported package manager/,
  });
});

test("keeps the scaffold successful when the selected package manager is missing", async () => {
  const previousPath = process.env.PATH;
  process.env.PATH = os.tmpdir();

  try {
    const installed = await installProjectDependencies(
      {
        name: "valid-project",
        language: "js",
        db: "mongodb",
        packageManager: "bun",
        install: true,
      },
      os.tmpdir()
    );

    assert.equal(installed, false);
  } finally {
    if (previousPath === undefined) {
      delete process.env.PATH;
    } else {
      process.env.PATH = previousPath;
    }
  }
});

test("formats common filesystem errors with a recovery hint", () => {
  const error = Object.assign(new Error("open '/private/path'"), {
    code: "EACCES",
  });
  assert.match(describeError(error), /Permission denied/);
  assert.match(describeError(error), /Check your access rights/);
  assert.equal(
    describeError({ message: "child process failed" }),
    "child process failed"
  );
  assert.equal(describeError(undefined), "No error details were provided.");
});

test("resolves metadata fallback and reports missing or malformed files", async () => {
  const directory = await createTemporaryDirectory();
  const missing = path.join(directory, "missing.json");
  const valid = path.join(directory, "package.json");
  await writeFile(valid, JSON.stringify({ version: "2.3.4" }));

  assert.equal(await resolveAppVersion([missing, valid]), "2.3.4");
  await assert.rejects(resolveAppVersion([missing]), {
    message: /Could not find application metadata/,
  });

  const malformed = path.join(directory, "malformed.json");
  await writeFile(malformed, "{ invalid");
  await assert.rejects(resolveAppVersion([malformed]), {
    message: /Invalid JSON in application metadata/,
  });
});

test("reports missing templates and malformed copied package files", async () => {
  const directory = await createTemporaryDirectory();
  const missingTemplate = path.join(directory, "missing-template");
  const destination = path.join(directory, "project");
  const config = {
    name: "valid-project",
    language: "js",
    db: "mongodb",
    packageManager: "npm",
    install: false,
  };

  await assert.rejects(copyDir(missingTemplate, destination, config), {
    message: /Unable to access template source/,
  });

  const template = path.join(directory, "template");
  await mkdir(template);
  await writeFile(path.join(template, "package.json"), "{ invalid");
  await assert.rejects(copyDir(template, destination, config), {
    message: /Unable to read the copied package configuration/,
  });
});

test("does not overwrite a non-empty project directory", async () => {
  const directory = await createTemporaryDirectory();
  const projectDirectory = path.join(directory, "occupied");
  const sentinelPath = path.join(projectDirectory, "keep.txt");
  await mkdir(projectDirectory);
  await writeFile(sentinelPath, "preserve");

  const childSource = `
    import scaffoldProject from ${JSON.stringify(
      pathToFileURL(path.join(root, "dist/bin/scaffoldProject.js")).href
    )};
    try {
      await scaffoldProject({
        name: "occupied",
        language: "js",
        db: "mongodb",
        packageManager: "npm",
        install: false,
      });
      process.exitCode = 2;
    } catch (error) {
      console.error(error.message);
    }
  `;
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", childSource],
    { cwd: directory, encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /not empty/i);
  assert.equal(await readFile(sentinelPath, "utf8"), "preserve");
});

test("scaffolds the Prisma placeholder without inventing a datasource", async () => {
  const directory = await createTemporaryDirectory();
  const childSource = `
    import scaffoldProject from ${JSON.stringify(
      pathToFileURL(path.join(root, "dist/bin/scaffoldProject.js")).href
    )};
    await scaffoldProject({
      name: "prisma-none",
      language: "js",
      db: "none",
      orm: "prisma",
      packageManager: "npm",
      install: false,
    });
  `;
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", childSource],
    { cwd: directory, encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);
  const projectPath = path.join(directory, "prisma-none");
  const packageJson = JSON.parse(
    await readFile(path.join(projectPath, "package.json"), "utf8")
  );
  assert.equal(packageJson.name, "prisma-none");
  assert.equal(packageJson.dependencies["@prisma/client"], "^6.1.0");
  assert.equal(packageJson.devDependencies.prisma, "^6.1.0");
  assert.equal(packageJson.scripts["prisma:init"], "prisma init");
  assert.equal("postinstall" in packageJson.scripts, false);
  await assert.rejects(
    readFile(path.join(projectPath, "prisma/schema.prisma")),
    { code: "ENOENT" }
  );
  assert.match(
    await readFile(path.join(projectPath, "prisma/README.md"), "utf8"),
    /intentionally has no Prisma schema or\s+datasource/
  );
});

test("scaffolds the TypeScript Prisma no-database template", async () => {
  const directory = await createTemporaryDirectory();
  const childSource = `
    import scaffoldProject from ${JSON.stringify(
      pathToFileURL(path.join(root, "dist/bin/scaffoldProject.js")).href
    )};
    await scaffoldProject({
      name: "prisma-ts-none",
      language: "ts",
      db: "none",
      orm: "prisma",
      packageManager: "npm",
      install: false,
    });
  `;
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", childSource],
    { cwd: directory, encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);
  const projectPath = path.join(directory, "prisma-ts-none");
  const packageJson = JSON.parse(
    await readFile(path.join(projectPath, "package.json"), "utf8")
  );
  assert.equal(packageJson.name, "prisma-ts-none");
  assert.equal(packageJson.scripts.build, "tsc -p tsconfig.json");
  assert.equal(packageJson.scripts.dev, "tsx watch src/app.ts");
  assert.equal(packageJson.dependencies["@prisma/client"], "^6.1.0");
  assert.equal(packageJson.devDependencies.prisma, "^6.1.0");
  assert.match(
    await readFile(path.join(projectPath, "src/app.ts"), "utf8"),
    /from "\.\/routes\/api\.route\.js"/
  );
  assert.match(
    await readFile(path.join(projectPath, "prisma/README.md"), "utf8"),
    /intentionally has no Prisma schema or\s+datasource/
  );
});

test("CLI handles help and unsupported arguments without starting prompts", () => {
  const help = spawnSync(process.execPath, ["dist/bin/script.js", "--help"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage: exp/);

  const unsupported = spawnSync(
    process.execPath,
    ["dist/bin/script.js", "--unknown"],
    { cwd: root, encoding: "utf8" }
  );
  assert.equal(unsupported.status, 1);
  assert.match(unsupported.stderr + unsupported.stdout, /Unsupported argument/);
  assert.match(unsupported.stderr + unsupported.stdout, /exp --help/);
});
