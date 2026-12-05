import pool from "../configs/db";
import type { User } from "../interfaces/types";

export const getAllUsers = async (): Promise<User[]> => {
  const result = await pool.query(
    "SELECT id, name, email, age, created_at, updated_at FROM users ORDER BY id"
  );
  return result.rows as User[];
};

export const getUserById = async (id: number): Promise<User | null> => {
  const result = await pool.query(
    "SELECT id, name, email, age, created_at, updated_at FROM users WHERE id = $1",
    [id]
  );
  return (result.rows[0] as User) || null;
};

export const findByEmail = async (email: string): Promise<User | null> => {
  const result = await pool.query(
    "SELECT id, name, email, password, age, created_at, updated_at FROM users WHERE email = $1",
    [email]
  );
  return (result.rows[0] as User) || null;
};

export const createUser = async (data: Partial<User>): Promise<User> => {
  const { name, email, password, age = 0 } = data;
  if (!name || !email || !password) {
    throw new Error("Name, email, and password are required");
  }
  const result = await pool.query(
    "INSERT INTO users(name, email, password, age) VALUES($1, $2, $3, $4) RETURNING id, name, email, age, created_at, updated_at",
    [name, email, password, age]
  );
  if (!result.rows[0]) {
    throw new Error("Failed to create user");
  }
  return result.rows[0] as User;
};

export const updateUser = async (
  id: number,
  data: Partial<User>
): Promise<User | null> => {
  const fields: string[] = [];
  const params: Array<string | number> = [];

  if (data.name !== undefined) {
    fields.push(`name = $${params.length + 1}`);
    params.push(data.name);
  }
  if (data.email !== undefined) {
    fields.push(`email = $${params.length + 1}`);
    params.push(data.email);
  }
  if (data.password !== undefined) {
    fields.push(`password = $${params.length + 1}`);
    params.push(data.password);
  }
  if (data.age !== undefined) {
    fields.push(`age = $${params.length + 1}`);
    params.push(data.age);
  }

  if (fields.length === 0) {
    return await getUserById(id);
  }

  params.push(id);
  const result = await pool.query(
    `UPDATE users SET ${fields.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = $${params.length} RETURNING id, name, email, age, created_at, updated_at`,
    params
  );
  return (result.rows[0] as User) || null;
};

export const deleteUser = async (id: number): Promise<User | null> => {
  const result = await pool.query(
    "DELETE FROM users WHERE id = $1 RETURNING id, name, email, age, created_at, updated_at",
    [id]
  );
  return (result.rows[0] as User) || null;
};
