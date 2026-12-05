import * as userService from "../services/user.service";
import asyncHandler from "../utils/asyncHandler";
import type { Request, Response } from "express";

export const getUsers = asyncHandler(async (_req: Request, res: Response) => {
  const result = await userService.getUsers();
  res.status(result.status).json(result);
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await userService.getUser(Number(req.params.id));
  res.status(result.status).json(result);
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await userService.createNewUser(req.body);
  res.status(result.status).json(result);
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await userService.updateExistingUser(
    Number(req.params.id),
    req.body
  );
  res.status(result.status).json(result);
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await userService.deleteExistingUser(Number(req.params.id));
  res.status(result.status).json(result);
});
