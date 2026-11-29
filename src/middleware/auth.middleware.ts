
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { AppError } from "../utils/appError.js";

export const authenticate: RequestHandler = (req, res, next) => {
  // 1. Get Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new AppError(401, "Authentication token is required"));
  }

  // 2. Support both Bearer token and Raw token
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return next(new AppError(401, "Authentication token is required"));
  }

  // 3. Check JWT secret
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return next(new AppError(500, "JWT_SECRET is not configured"));
  }

  try {
    // 4. Verify JWT token
    const decoded = jwt.verify(token, jwtSecret);

    // 5. Validate JWT payload
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      !Number.isInteger(decoded.id) ||
      decoded.id <= 0 ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      return next(new AppError(401, "Invalid authentication token"));
    }

    // 6. Attach user information to request
    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    // 7. Continue to next middleware/controller
    next();
  } catch {
    return next(new AppError(401, "Invalid or expired authentication token"));
  }
};
