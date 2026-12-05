import sqlite3 from "sqlite3";
import config from "./config";

export type SqliteParam = string | number | bigint | null | Uint8Array;
export interface RunResult {
  lastID: number;
  changes: number;
}

let db: sqlite3.Database | null = null;

const openDatabase = (): Promise<sqlite3.Database> =>
  new Promise((resolve, reject) => {
    const database = new sqlite3.Database(
      config.db.filename,
      sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
      (error) => {
        if (error) {
          reject(error);
        } else {
          resolve(database);
        }
      }
    );
  });

const run = (
  sql: string,
  params: SqliteParam[] = []
): Promise<RunResult> =>
  new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized. Call connectDB() first."));
      return;
    }
    db.run(sql, params, function (error) {
      if (error) {
        reject(error);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });

const all = (
  sql: string,
  params: SqliteParam[] = []
): Promise<Record<string, unknown>[]> =>
  new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized. Call connectDB() first."));
      return;
    }
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
      } else {
        resolve(rows as Record<string, unknown>[]);
      }
    });
  });

export const connectDB = async (): Promise<void> => {
  try {
    db = await openDatabase();
    const rows = await all("SELECT 1 + 1 AS solution");
    console.log("The solution is:", rows[0].solution);
    console.log(`✅ SQLite DB Connected: ${config.db.filename}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ SQLite DB connection error:", message);
    process.exit(1);
  }
};

export const getDB = (): sqlite3.Database => {
  if (!db) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return db;
};

export const query = async (
  sql: string,
  params: SqliteParam[] = []
): Promise<Record<string, unknown>[] | RunResult> => {
  try {
    const statement = sql.trim().split(/\s+/)[0].toUpperCase();
    if (
      statement === "SELECT" ||
      statement === "PRAGMA" ||
      statement === "WITH"
    ) {
      return await all(sql, params);
    }
    return await run(sql, params);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Query error:", message);
    throw error;
  }
};
