import pool from "../configs/db";

export const ensureUsersTable = async (): Promise<void> => {
  const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      age INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(sql);
    console.log("✅ Users table ensured");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Error ensuring users table:", message);
    throw error;
  }
};
