import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from "express";
import morgan from "morgan";
import createError from "http-errors";
import cors from "cors";
import dotenv from "dotenv";
import apiRoutes from "./routes/api.route.js";

dotenv.config();

const port = Number(process.env.PORT) || 3000;
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/", (_req: Request, res: Response) => {
  res.json({ message: "API is running 🚀" });
});

app.use("/api", apiRoutes);

app.use((_req, _res, next) => {
  next(createError.NotFound());
});

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = typeof error?.status === "number" ? error.status : 500;

  res.status(status).json({
    success: false,
    message: error?.message || "Internal Server Error",
  });
};

app.use(errorHandler);

const server = app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  const reason =
    error.code === "EADDRINUSE"
      ? `Port ${port} is already in use. Set PORT to another available port.`
      : `Unable to start the server: ${error.message}`;

  console.error(reason);
  process.exitCode = 1;
});
