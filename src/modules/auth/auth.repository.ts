import { pool } from "../../db/index.js";
import type { ISignupPayload } from "./auth.interface.js";

// Signup user
const signupUserIntoDB = async (payload: ISignupPayload) => {
  const { name, email, password, role } = payload;

  const result = await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, password, role],
  );

  return result.rows[0];
};

// Find user by email for login
const findUserByEmail = async (email: string) => {
  const result = await pool.query(
    `
      SELECT id, name, email, password, role
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  return result.rows[0] || null;
};

export const authRepository = {
  signupUserIntoDB,
  findUserByEmail,
};