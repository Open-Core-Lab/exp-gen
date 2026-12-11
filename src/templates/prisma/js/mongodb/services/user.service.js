import * as userRepo from "../repositories/user.repository.js";
import {
  successResponse,
  errorResponse,
  getDatabaseErrorStatus,
} from "../utils/response.js";

export const getUsers = async () => {
  try {
    const users = await userRepo.getAllUsers();
    return successResponse(users, "Users fetched successfully");
  } catch (err) {
    err.status = getDatabaseErrorStatus(err);
    return errorResponse(err, "Failed to fetch users");
  }
};

export const getUser = async (id) => {
  try {
    const user = await userRepo.getUserById(id);
    if (!user) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }
    return successResponse(user, "User fetched successfully");
  } catch (err) {
    err.status = getDatabaseErrorStatus(err);
    return errorResponse(err, "Failed to fetch user");
  }
};

export const createNewUser = async (data) => {
  try {
    const user = await userRepo.createUser(data);
    const response = successResponse(user, "User created successfully");
    return { ...response, status: 201 };
  } catch (err) {
    err.status = getDatabaseErrorStatus(err);
    return errorResponse(err, "Failed to create user");
  }
};

export const updateExistingUser = async (id, data) => {
  try {
    const user = await userRepo.updateUser(id, data);
    if (!user) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }
    return successResponse(user, "User updated successfully");
  } catch (err) {
    err.status = getDatabaseErrorStatus(err);
    return errorResponse(err, "Failed to update user");
  }
};

export const deleteExistingUser = async (id) => {
  try {
    const user = await userRepo.deleteUser(id);
    if (!user) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }
    return successResponse(user, "User deleted successfully");
  } catch (err) {
    err.status = getDatabaseErrorStatus(err);
    return errorResponse(err, "Failed to delete user");
  }
};
