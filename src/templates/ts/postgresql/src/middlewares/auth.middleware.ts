import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { errorResponse } from "../utils/response";

export const protect = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json(
          errorResponse(
            { status: 401 },
            "Authorization token missing or malformed"
          )
        );
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json(errorResponse({ status: 401 }, "Not authorized, token missing"));
    }

    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET as string);
      next();
    } catch (error) {
      if (error instanceof Error && error.name === "TokenExpiredError") {
        return res
          .status(401)
          .json(errorResponse({ status: 401 }, "Token expired"));
      }
      return res
        .status(401)
        .json(errorResponse({ status: 401 }, "Unauthorized: Invalid token"));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res
      .status(500)
      .json(errorResponse({ status: 500 }, "Server error: " + message));
  }
};
