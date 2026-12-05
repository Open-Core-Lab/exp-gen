import * as userRepo from "../repositories/user.repository";
import type { User } from "../interfaces/types";
import type { CreateUserDTO, UpdateUserDTO } from "../dtos/user.dto";
import { successResponse, errorResponse } from "../utils/response";

export const getUsers = async () => {
  try {
    const users = await userRepo.getAllUsers();
    return successResponse(users, "Users fetched successfully");
  } catch (error) {
    return errorResponse(error, "Failed to fetch users");
  }
};

export const getUser = async (id: number) => {
  try {
    const user = await userRepo.getUserById(id);
    if (!user) throw new Error("User not found");
    return successResponse(user, "User fetched successfully");
  } catch (error) {
    return errorResponse(error, "Failed to fetch user");
  }
};

export const createNewUser = async (data: Partial<CreateUserDTO>) => {
  try {
    const user = await userRepo.createUser(data);
    return successResponse(user, "User created successfully");
  } catch (error) {
    return errorResponse(error, "Failed to create user");
  }
};

export const updateExistingUser = async (
  id: number,
  data: Partial<UpdateUserDTO>
) => {
  try {
    const user = await userRepo.updateUser(id, data);
    if (!user) throw new Error("User not found");
    return successResponse(user, "User updated successfully");
  } catch (error) {
    return errorResponse(error, "Failed to update user");
  }
};

export const deleteExistingUser = async (id: number) => {
  try {
    const user = await userRepo.deleteUser(id);
    if (!user) throw new Error("User not found");
    return successResponse(user, "User deleted successfully");
  } catch (error) {
    return errorResponse(error, "Failed to delete user");
  }
};
