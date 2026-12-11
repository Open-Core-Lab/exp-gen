export type ProjectConfig = {
  name: string;
  language: "ts" | "js";
  db: "mongodb" | "mysql" | "sqlite" | "postgresql" | "none";
  orm?: "mongoose" | "prisma";
  packageManager: "npm" | "pnpm" | "yarn" | "bun";
  install: boolean;
};
