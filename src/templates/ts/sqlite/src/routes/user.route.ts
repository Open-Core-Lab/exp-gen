import { Router } from "express";
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
} from "../controllers/user.controller";
import { protect } from "../middlewares/auth.middleware";
import { successResponse } from "../utils/response";
import type { Request, Response } from "express";

const router = Router();

router.get("/protected", protect, (req: Request, res: Response) => {
  res.json(successResponse({ user: req.user }, "Protected route accessed"));
});

router.get("/users", getUsers);
router.get("/users/:id", protect, getUser);
router.post("/users", createUser);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

export default router;
