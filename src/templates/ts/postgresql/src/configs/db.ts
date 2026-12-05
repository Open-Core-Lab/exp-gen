import { Pool, PoolClient } from "pg";
import config from "./config";

const pool = new Pool({
  user: config.db.user,
  host: config.db.host,
  database: config.db.database,
  password: config.db.password,
  port: config.db.port,
});

export const connectDB = async (): Promise<void> => {
  let client: PoolClient | null = null;
  try {
    client = await pool.connect();
    await client.query("SELECT 1 + 1 AS solution");
    console.log("🚀 Connected to PostgreSQL database");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ PostgreSQL connection error:", message);
    process.exit(1);
  } finally {
    client?.release();
  }
};

export default pool;
