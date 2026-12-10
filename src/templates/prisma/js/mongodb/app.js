import express from "express";
import morgan from "morgan";
import createError from "http-errors";
import cors from "cors";
import dotenv from "dotenv";
import apiRoutes from "./routes/user.route.js";
import authRoutes from "./routes/auth.route.js";
import { connectDB, disconnectDB } from "./configs/db.js";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Routes
app.get("/", (req, res) => res.json({ message: "API is running 🚀" }));
app.use("/api", apiRoutes); // user routes
app.use("/api/auth", authRoutes); // login route

// 404 handler
app.use((req, res, next) => {
  next(createError.NotFound());
});

// Global error handler
app.use((err, req, res, next) => {
  void next;
  const status =
    err.status ||
    (err.code === "P2002"
      ? 409
      : err.code === "P2025" || err.code === "P2023"
        ? 404
        : 500);

  res.status(status).json({
    success: false,
    message: status === 500 ? "Internal Server Error" : err.message,
    error: err.message,
  });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running @ http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Closing database connection.`);
  await disconnectDB();
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
