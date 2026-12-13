export type ProjectConfig = {
  /** Project directory name and generated package name. */
  name: string;
  /** Language used by the generated application. */
  language: "ts" | "js";
  /** Database stack selected for the project template. */
  db: "mongodb" | "mysql" | "sqlite" | "postgresql" | "none";
  /** Optional ORM; currently supported only for JavaScript MongoDB projects. */
  orm?: "mongoose" | "prisma";
  /** Package manager used for dependency installation and run instructions. */
  packageManager: "npm" | "pnpm" | "yarn" | "bun";
  /** Whether dependency installation should run after template copying. */
  install: boolean;
};
