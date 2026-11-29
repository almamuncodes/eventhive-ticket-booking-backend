
import { Router } from "express";
import { authController } from "./auth.controller.js";

const router = Router();

// Signup API
router.post("/signup", authController.signupUser);

// Login API
router.post("/login", authController.loginUser);

export const authRouter = router;
