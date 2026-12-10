import prisma from "../configs/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { successResponse, errorResponse } from "../utils/response.js";

// Login endpoint
export const login = asyncHandler(async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json(
          errorResponse({ status: 400 }, "Email and password are required")
        );
    }

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json(errorResponse(null, "Invalid credentials"));
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json(errorResponse(null, "Invalid credentials"));
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    res.json(successResponse({ token }, "Login successful"));
  } catch (error) {
    const status = error.code === "P2002" ? 409 : error.status || 500;
    error.status = status;
    res.status(status).json(errorResponse(error, "Login failed"));
  }
});

export const signup = asyncHandler(async (req, res) => {
  try {
    const { name, email, password, age } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json(
          errorResponse(
            { status: 400 },
            "Name, email, and password are required"
          )
        );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json(errorResponse(null, "User already exists"));
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        age: age ?? 0,
      },
      select: {
        id: true,
        name: true,
        email: true,
        age: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Generate token
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    res
      .status(201)
      .json(successResponse({ token, user: newUser }, "Signup successful"));
  } catch (error) {
    const status = error.code === "P2002" ? 409 : error.status || 500;
    error.status = status;
    res.status(status).json(errorResponse(error, "Signup failed"));
  }
});
