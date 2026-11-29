
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";

import type { ISignupPayload, ILoginPayload } from "./auth.interface.js";

import { authRepository } from "./auth.repository.js";
import { AppError } from "../../utils/appError.js";

// Check duplicate email error
const isDuplicateEmailError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
};

// Signup user
const signupUserIntoDB = async (payload: ISignupPayload) => {
  // Validate required fields
  if (
    !payload ||
    typeof payload.name !== "string" ||
    !payload.name.trim() ||
    typeof payload.email !== "string" ||
    !payload.email.trim() ||
    typeof payload.password !== "string" ||
    !payload.password
  ) {
    throw new AppError(400, "Name, email and password are required", [
      "Name, email and password are required",
    ]);
  }

  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    throw new AppError(400, "Invalid email format", ["Invalid email format"]);
  }

  // Set default role
  const role = payload.role ?? "attendee";

  // Validate role
  if (role !== "attendee" && role !== "organizer") {
    throw new AppError(400, "Invalid user role", [
      "Role must be attendee or organizer",
    ]);
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const userData: ISignupPayload = {
    name,
    email,
    password: hashedPassword,
    role,
  };

  try {
    return await authRepository.signupUserIntoDB(userData);
  } catch (error) {
    // Handle duplicate email
    if (isDuplicateEmailError(error)) {
      throw new AppError(409, "Email already exists");
    }

    throw error;
  }
};


// Login user
const loginUser = async (payload: ILoginPayload) => {

  // Validate payload
  if (!payload || typeof payload !== "object") {
    throw new AppError(400, "Email and password are required", [
      "Email and password are required",
    ]);
  }

  const { email, password } = payload;

  // Validate required fields
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new AppError(400, "Email and password are required", [
      "Email and password are required",
    ]);
  }

  // Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // Validate email format
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(normalizedEmail)) {
    throw new AppError(400, "Invalid email format", ["Invalid email format"]);
  }

  // Find user by email
  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  // Compare password
  const isPasswordMatched = await bcrypt.compare(password, user.password);

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  // Check JWT secret
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new AppError(500, "JWT_SECRET is not configured");
  }

  // Generate JWT token
  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

  const signOptions: SignOptions = {
    expiresIn: expiresIn as NonNullable<SignOptions["expiresIn"]>,
  };

  const token = jwt.sign(jwtPayload, jwtSecret, signOptions);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};


export const authService = {
  signupUserIntoDB,
  loginUser,
};
